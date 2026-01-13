import { Currency } from "@/domain/value-objects/currency";
import { PaymentStatus, PaymentMethod } from "@/domain/value-objects/payment-status";

export interface Payment {
  id: string;
  orgId: string;
  debtId: string;
  amount: number;
  currency: Currency;
  paymentMethod: PaymentMethod;
  reference: string | null;
  receiptUrl: string | null;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentWithDebt extends Payment {
  debt: {
    id: string;
    customerId: string;
    customerName: string;
    amountUsd: number;
    amountBs: number;
    status: string;
  };
}
