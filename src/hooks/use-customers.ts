"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CustomerDTO, CreateCustomerDTO } from "@/application/dtos/customer.dto";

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

async function fetchCustomers(search?: string): Promise<CustomerDTO[]> {
  const params = new URLSearchParams();
  if (search) {
    params.set("search", search);
  }

  const response = await fetch(`/api/customers?${params.toString()}`);
  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al cargar clientes");
  }

  return (json as ApiResponse<CustomerDTO[]>).data;
}

async function createCustomerApi(data: CreateCustomerDTO): Promise<CustomerDTO> {
  const response = await fetch("/api/customers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al crear cliente");
  }

  return (json as ApiResponse<CustomerDTO>).data;
}

export function useCustomers(search?: string) {
  return useQuery({
    queryKey: ["customers", search],
    queryFn: () => fetchCustomers(search),
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCustomerApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}
