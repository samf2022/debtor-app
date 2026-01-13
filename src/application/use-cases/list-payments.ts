import { PaymentRepository } from "@/application/ports/payment-repository";
import { PaymentWithDebtDTO, PaymentsListDTO } from "@/application/dtos/payment.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";
import { PaymentStatus } from "@/domain/value-objects/payment-status";
import { PaymentWithDebt } from "@/domain/entities/payment";

function toDTO(payment: PaymentWithDebt): PaymentWithDebtDTO {
  return {
    id: payment.id,
    debtId: payment.debtId,
    amount: payment.amount,
    currency: payment.currency,
    paymentMethod: payment.paymentMethod,
    reference: payment.reference,
    receiptUrl: payment.receiptUrl,
    status: payment.status,
    createdAt: payment.createdAt.toISOString(),
    debt: payment.debt,
  };
}

export async function listPayments(
  scope: AuthScope,
  repository: PaymentRepository,
  status?: PaymentStatus
): Promise<PaymentsListDTO> {
  const payments = await repository.findAll(scope.orgId, status);

  return {
    payments: payments.map(toDTO),
    total: payments.length,
  };
}
