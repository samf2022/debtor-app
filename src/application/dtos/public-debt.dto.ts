import { z } from "zod";
import { DebtStatus } from "@/domain/value-objects/currency";
import { PaymentMethod } from "@/domain/value-objects/payment-status";

// Minimal debt info for public portal (no extra PII)
export interface PublicDebtDTO {
  id: string;
  orgName: string;
  amountUsd: number;
  amountBs: number;
  bcvRate: number;
  status: DebtStatus;
  description: string | null;
}

export const reportPaymentSchema = z
  .object({
    amount: z.number().positive("El monto debe ser mayor a 0"),
    currency: z.enum(["usd", "bs"], {
      errorMap: () => ({ message: "Moneda debe ser USD o Bs" }),
    }),
    paymentMethod: z.enum(["transfer", "mobile_payment", "cash", "other"], {
      errorMap: () => ({ message: "Método de pago inválido" }),
    }),
    reference: z.string().max(100).nullable().optional(),
    receiptPath: z.string().nullable().optional(),
  })
  .refine((data) => data.reference || data.receiptPath, {
    message: "Debe proporcionar al menos una referencia o un comprobante",
    path: ["reference"],
  });

export type ReportPaymentDTO = z.infer<typeof reportPaymentSchema>;

export interface ReportPaymentInput {
  debtId: string;
  orgId: string;
  amount: number;
  currency: "usd" | "bs";
  paymentMethod: PaymentMethod;
  reference: string | null;
  receiptUrl: string | null;
}
