import { Currency, DebtStatus } from "@/domain/value-objects/currency";

export interface Debt {
  id: string;
  orgId: string;
  customerId: string;
  amountUsd: number;
  amountBs: number;
  exchangeRate: number;
  dueDate: Date | null;
  status: DebtStatus;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDebtInput {
  customerId: string;
  baseCurrency: Currency;
  amount: number;
  dueDate?: Date | null;
  description?: string | null;
}
