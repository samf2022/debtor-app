"use client";

import { useQuery } from "@tanstack/react-query";
import { SettingsDTO } from "@/application/dtos/settings.dto";

interface ApiResponse<T> {
  data: T;
}

interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

async function fetchSettings(): Promise<SettingsDTO | null> {
  const response = await fetch("/api/settings");

  if (response.status === 404) {
    return null;
  }

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al cargar configuración");
  }

  return (json as ApiResponse<SettingsDTO>).data;
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
  });
}
