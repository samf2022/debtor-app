import { PaymentRepository } from "@/application/ports/payment-repository";
import { PaymentDTO } from "@/application/dtos/payment.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export async function rejectPayment(
  scope: AuthScope,
  repository: PaymentRepository,
  paymentId: string
): Promise<PaymentDTO> {
  const payment = await repository.updateStatus(scope.orgId, paymentId, "rejected");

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
  };
}
