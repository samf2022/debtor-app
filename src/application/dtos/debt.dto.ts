import { z } from "zod";
import { Currency, DebtStatus } from "@/domain/value-objects/currency";

export type { Currency, DebtStatus };

export const createDebtSchema = z.object({
  customerId: z.string().uuid("ID de cliente inválido"),
  baseCurrency: z.enum(["usd", "bs"], {
    errorMap: () => ({ message: "Moneda debe ser USD o Bs" }),
  }),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  dueDate: z.string().datetime().nullable().optional(),
  description: z.string().max(500).nullable().optional(),
});

export type CreateDebtDTO = z.infer<typeof createDebtSchema>;

export interface DebtDTO {
  id: string;
  customerId: string;
  amountUsd: number;
  amountBs: number;
  exchangeRate: number;
  dueDate: string | null;
  status: DebtStatus;
  description: string | null;
  createdAt: string;
}

export interface DebtWithCustomerDTO extends DebtDTO {
  customerName: string;
  customerPhone: string;
}

export interface DebtsListDTO {
  debts: DebtDTO[];
  total: number;
}

export interface SendWhatsAppResponseDTO {
  waUrl: string;
  message: string;
}

export const debtStatusLabels: Record<DebtStatus, string> = {
  pending: "Pendiente",
  partial: "Parcial",
  paid: "Pagada",
};

export const currencyLabels: Record<Currency, string> = {
  usd: "USD",
  bs: "Bs",
};
