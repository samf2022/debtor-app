import { z } from "zod";
import { Currency } from "@/domain/value-objects/currency";
import { PaymentStatus, PaymentMethod } from "@/domain/value-objects/payment-status";

export type { PaymentStatus, PaymentMethod };

export const confirmPaymentSchema = z.object({
  overrideAmount: z.number().positive().optional(),
  overrideCurrency: z.enum(["usd", "bs"]).optional(),
});

export type ConfirmPaymentDTO = z.infer<typeof confirmPaymentSchema>;

export interface PaymentDTO {
  id: string;
  debtId: string;
  amount: number;
  currency: Currency;
  paymentMethod: PaymentMethod;
  reference: string | null;
  receiptUrl: string | null;
  status: PaymentStatus;
  createdAt: string;
}

export interface PaymentWithDebtDTO extends PaymentDTO {
  debt: {
    id: string;
    customerId: string;
    customerName: string;
    amountUsd: number;
    amountBs: number;
    status: string;
  };
}

export interface PaymentsListDTO {
  payments: PaymentWithDebtDTO[];
  total: number;
}

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending_verification: "Pendiente",
  confirmed: "Confirmado",
  rejected: "Rechazado",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  transfer: "Transferencia",
  mobile_payment: "Pago Móvil",
  cash: "Efectivo",
  other: "Otro",
};
