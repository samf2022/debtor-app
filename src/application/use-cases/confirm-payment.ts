import { PaymentRepository } from "@/application/ports/payment-repository";
import { ConfirmPaymentDTO, PaymentDTO } from "@/application/dtos/payment.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export interface ConfirmPaymentResult {
  payment: PaymentDTO;
  debtStatus: string;
}

export async function confirmPayment(
  scope: AuthScope,
  repository: PaymentRepository,
  paymentId: string,
  input?: ConfirmPaymentDTO
): Promise<ConfirmPaymentResult> {
  const result = await repository.confirmPayment(
    scope.orgId,
    paymentId,
    input?.overrideAmount,
    input?.overrideCurrency
  );

  return {
    payment: {
      id: result.payment.id,
      debtId: result.payment.debtId,
      amount: result.payment.amount,
      currency: result.payment.currency,
      paymentMethod: result.payment.paymentMethod,
      reference: result.payment.reference,
      receiptUrl: result.payment.receiptUrl,
      status: result.payment.status,
      createdAt: result.payment.createdAt.toISOString(),
    },
    debtStatus: result.debtStatus,
  };
}
