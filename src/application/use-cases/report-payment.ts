import { SupabaseClient } from "@supabase/supabase-js";
import { ReportPaymentInput } from "@/application/dtos/public-debt.dto";

interface PaymentRow {
  id: string;
  debt_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  reference: string | null;
  receipt_url: string | null;
  status: string;
  created_at: string;
}

export interface ReportPaymentResult {
  id: string;
  status: string;
}

export async function reportPayment(
  client: SupabaseClient,
  input: ReportPaymentInput
): Promise<ReportPaymentResult> {
  // Verify debt exists and is not fully paid
  const { data: debt, error: debtError } = await client
    .from("debts")
    .select("id, org_id, status")
    .eq("id", input.debtId)
    .single();

  if (debtError || !debt) {
    throw new Error("Deuda no encontrada");
  }

  if (debt.status === "paid") {
    throw new Error("Esta deuda ya está pagada");
  }

  if (debt.org_id !== input.orgId) {
    throw new Error("Deuda no encontrada");
  }

  // Create payment with pending_verification status
  const { data: payment, error: paymentError } = await client
    .from("payments")
    .insert({
      org_id: input.orgId,
      debt_id: input.debtId,
      amount: input.amount,
      currency: input.currency,
      payment_method: input.paymentMethod,
      reference: input.reference,
      receipt_url: input.receiptUrl,
      status: "pending_verification",
    })
    .select()
    .single();

  if (paymentError) {
    throw new Error(`Error al registrar pago: ${paymentError.message}`);
  }

  const paymentRow = payment as PaymentRow;

  return {
    id: paymentRow.id,
    status: paymentRow.status,
  };
}
