import { Payment, PaymentWithDebt } from "@/domain/entities/payment";
import { PaymentStatus } from "@/domain/value-objects/payment-status";

export interface PaymentRepository {
  findAll(orgId: string, status?: PaymentStatus): Promise<PaymentWithDebt[]>;
  findById(orgId: string, id: string): Promise<PaymentWithDebt | null>;
  updateStatus(orgId: string, id: string, status: PaymentStatus): Promise<Payment>;
  confirmPayment(
    orgId: string,
    paymentId: string,
    overrideAmount?: number,
    overrideCurrency?: string
  ): Promise<{ payment: Payment; debtStatus: string }>;
}
