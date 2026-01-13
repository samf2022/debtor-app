"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DebtDTO, CreateDebtDTO, SendWhatsAppResponseDTO } from "@/application/dtos/debt.dto";
import { DebtStatus } from "@/domain/value-objects/currency";

interface ApiResponse<T> {
  data: T;
  meta?: { total?: number };
}

interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

async function fetchDebts(customerId: string, status?: DebtStatus): Promise<DebtDTO[]> {
  const params = new URLSearchParams({ customer_id: customerId });
  if (status) {
    params.set("status", status);
  }

  const response = await fetch(`/api/debts?${params.toString()}`);
  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al cargar deudas");
  }

  return (json as ApiResponse<DebtDTO[]>).data;
}

async function createDebtApi(data: CreateDebtDTO): Promise<DebtDTO> {
  const response = await fetch("/api/debts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al crear deuda");
  }

  return (json as ApiResponse<DebtDTO>).data;
}

async function sendWhatsAppApi(debtId: string): Promise<SendWhatsAppResponseDTO> {
  const response = await fetch(`/api/debts/${debtId}/send-whatsapp`, {
    method: "POST",
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al generar enlace WhatsApp");
  }

  return (json as ApiResponse<SendWhatsAppResponseDTO>).data;
}

export function useDebts(customerId: string, status?: DebtStatus) {
  return useQuery({
    queryKey: ["debts", customerId, status],
    queryFn: () => fetchDebts(customerId, status),
    enabled: !!customerId,
  });
}

export function useCreateDebt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDebtApi,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["debts", data.customerId] });
      queryClient.invalidateQueries({ queryKey: ["kpis"] });
    },
  });
}

export function useSendWhatsApp() {
  return useMutation({
    mutationFn: sendWhatsAppApi,
  });
}
