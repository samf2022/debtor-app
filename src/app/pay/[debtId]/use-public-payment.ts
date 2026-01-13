"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { PublicDebtDTO } from "@/application/dtos/public-debt.dto";

interface ApiResponse<T> {
  data: T;
}

interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

async function fetchPublicDebt(debtId: string): Promise<PublicDebtDTO | null> {
  const response = await fetch(`/api/public/debts/${debtId}`);

  if (response.status === 404) {
    return null;
  }

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al cargar deuda");
  }

  return (json as ApiResponse<PublicDebtDTO>).data;
}

export function usePublicDebt(debtId: string) {
  return useQuery({
    queryKey: ["public-debt", debtId],
    queryFn: () => fetchPublicDebt(debtId),
    enabled: !!debtId,
    retry: false,
  });
}

interface UploadReceiptInput {
  file: File;
  debtId: string;
}

interface UploadReceiptResult {
  path: string;
}

async function uploadReceipt(input: UploadReceiptInput): Promise<UploadReceiptResult> {
  const formData = new FormData();
  formData.append("file", input.file);
  formData.append("debtId", input.debtId);

  const response = await fetch("/api/public/uploads/receipt", {
    method: "POST",
    body: formData,
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al subir archivo");
  }

  return (json as ApiResponse<UploadReceiptResult>).data;
}

export function useUploadReceipt() {
  return useMutation({
    mutationFn: uploadReceipt,
  });
}

interface ReportPaymentInput {
  debtId: string;
  amount: number;
  currency: "usd" | "bs";
  paymentMethod: "transfer" | "mobile_payment" | "cash" | "other";
  reference: string | null;
  receiptPath: string | null;
}

interface ReportPaymentResult {
  id: string;
  status: string;
}

async function reportPaymentApi(input: ReportPaymentInput): Promise<ReportPaymentResult> {
  const response = await fetch(`/api/public/debts/${input.debtId}/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amount,
      currency: input.currency,
      paymentMethod: input.paymentMethod,
      reference: input.reference,
      receiptPath: input.receiptPath,
    }),
  });

  const json = await response.json();

  if (!response.ok) {
    const error = json as ApiError;
    throw new Error(error.error?.message || "Error al reportar pago");
  }

  return (json as ApiResponse<ReportPaymentResult>).data;
}

export function useReportPayment() {
  return useMutation({
    mutationFn: reportPaymentApi,
  });
}
