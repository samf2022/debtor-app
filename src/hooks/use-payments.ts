"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PaymentWithDebtDTO, ConfirmPaymentDTO } from "@/application/dtos/payment.dto";
import { PaymentStatus } from "@/domain/value-objects/payment-status";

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

async function fetchPayments(status?: PaymentStatus): Promise<PaymentWithDebtDTO[]> {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }

  const response = await fetch(`/api/payments?${params.toString()}`);
  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al cargar pagos");
  }

  return (json as ApiResponse<PaymentWithDebtDTO[]>).data;
}

async function confirmPaymentApi(
  paymentId: string,
  data?: ConfirmPaymentDTO
): Promise<{ payment: PaymentWithDebtDTO; debtStatus: string }> {
  const response = await fetch(`/api/payments/${paymentId}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : "{}",
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al confirmar pago");
  }

  return (json as ApiResponse<{ payment: PaymentWithDebtDTO; debtStatus: string }>).data;
}

async function rejectPaymentApi(paymentId: string): Promise<PaymentWithDebtDTO> {
  const response = await fetch(`/api/payments/${paymentId}/reject`, {
    method: "POST",
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al rechazar pago");
  }

  return (json as ApiResponse<PaymentWithDebtDTO>).data;
}

export function usePayments(status?: PaymentStatus) {
  return useQuery({
    queryKey: ["payments", status],
    queryFn: () => fetchPayments(status),
  });
}

export function useConfirmPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ paymentId, data }: { paymentId: string; data?: ConfirmPaymentDTO }) =>
      confirmPaymentApi(paymentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      queryClient.invalidateQueries({ queryKey: ["kpis"] });
    },
  });
}

export function useRejectPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rejectPaymentApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}
