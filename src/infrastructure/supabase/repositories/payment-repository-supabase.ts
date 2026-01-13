import { SupabaseClient } from "@supabase/supabase-js";
import { PaymentRepository } from "@/application/ports/payment-repository";
import { Payment, PaymentWithDebt } from "@/domain/entities/payment";
import { PaymentStatus } from "@/domain/value-objects/payment-status";
import { Currency } from "@/domain/value-objects/currency";

interface PaymentRow {
  id: string;
  org_id: string;
  debt_id: string;
  amount: number;
  currency: Currency;
  payment_method: string;
  reference: string | null;
  receipt_url: string | null;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

interface PaymentWithDebtRow extends PaymentRow {
  debts: {
    id: string;
    customer_id: string;
    amount_usd: number;
    amount_bs: number;
    status: string;
    customers: {
      name: string;
    };
  };
}

function toDomain(row: PaymentRow): Payment {
  return {
    id: row.id,
    orgId: row.org_id,
    debtId: row.debt_id,
    amount: row.amount,
    currency: row.currency,
    paymentMethod: row.payment_method as Payment["paymentMethod"],
    reference: row.reference,
    receiptUrl: row.receipt_url,
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

function toPaymentWithDebt(row: PaymentWithDebtRow): PaymentWithDebt {
  return {
    ...toDomain(row),
    debt: {
      id: row.debts.id,
      customerId: row.debts.customer_id,
      customerName: row.debts.customers.name,
      amountUsd: row.debts.amount_usd,
      amountBs: row.debts.amount_bs,
      status: row.debts.status,
    },
  };
}

export class PaymentRepositorySupabase implements PaymentRepository {
  constructor(private client: SupabaseClient) {}

  async findAll(orgId: string, status?: PaymentStatus): Promise<PaymentWithDebt[]> {
    let query = this.client
      .from("payments")
      .select(`
        *,
        debts!inner (
          id,
          customer_id,
          amount_usd,
          amount_bs,
          status,
          customers!inner (
            name
          )
        )
      `)
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch payments: ${error.message}`);
    }

    return (data as PaymentWithDebtRow[]).map(toPaymentWithDebt);
  }

  async findById(orgId: string, id: string): Promise<PaymentWithDebt | null> {
    const { data, error } = await this.client
      .from("payments")
      .select(`
        *,
        debts!inner (
          id,
          customer_id,
          amount_usd,
          amount_bs,
          status,
          customers!inner (
            name
          )
        )
      `)
      .eq("org_id", orgId)
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch payment: ${error.message}`);
    }

    return toPaymentWithDebt(data as PaymentWithDebtRow);
  }

  async updateStatus(orgId: string, id: string, status: PaymentStatus): Promise<Payment> {
    const { data, error } = await this.client
      .from("payments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("org_id", orgId)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update payment status: ${error.message}`);
    }

    return toDomain(data as PaymentRow);
  }

  async confirmPayment(
    orgId: string,
    paymentId: string,
    overrideAmount?: number,
    overrideCurrency?: string
  ): Promise<{ payment: Payment; debtStatus: string }> {
    // First, get the payment and debt info
    const payment = await this.findById(orgId, paymentId);
    if (!payment) {
      throw new Error("Pago no encontrado");
    }

    // Update payment status to confirmed
    const updateData: Record<string, unknown> = {
      status: "confirmed",
      updated_at: new Date().toISOString(),
    };

    if (overrideAmount !== undefined) {
      updateData.amount = overrideAmount;
    }
    if (overrideCurrency !== undefined) {
      updateData.currency = overrideCurrency;
    }

    const { data: updatedPayment, error: paymentError } = await this.client
      .from("payments")
      .update(updateData)
      .eq("org_id", orgId)
      .eq("id", paymentId)
      .select()
      .single();

    if (paymentError) {
      throw new Error(`Failed to confirm payment: ${paymentError.message}`);
    }

    // Get all confirmed payments for this debt
    const { data: confirmedPayments, error: paymentsError } = await this.client
      .from("payments")
      .select("amount, currency")
      .eq("debt_id", payment.debtId)
      .eq("status", "confirmed");

    if (paymentsError) {
      throw new Error(`Failed to get confirmed payments: ${paymentsError.message}`);
    }

    // Get the debt details
    const { data: debt, error: debtError } = await this.client
      .from("debts")
      .select("amount_usd, amount_bs, exchange_rate")
      .eq("id", payment.debtId)
      .single();

    if (debtError) {
      throw new Error(`Failed to get debt: ${debtError.message}`);
    }

    // Calculate total paid in USD
    let totalPaidUsd = 0;
    for (const p of confirmedPayments) {
      if (p.currency === "usd") {
        totalPaidUsd += p.amount;
      } else {
        // Convert Bs to USD using the debt's exchange rate
        totalPaidUsd += p.amount / debt.exchange_rate;
      }
    }

    // Determine new debt status with 1% tolerance
    const tolerance = 0.01;
    let newDebtStatus: string;

    if (totalPaidUsd >= debt.amount_usd * (1 - tolerance)) {
      newDebtStatus = "paid";
    } else if (totalPaidUsd > 0) {
      newDebtStatus = "partial";
    } else {
      newDebtStatus = "pending";
    }

    // Update debt status
    const { error: debtUpdateError } = await this.client
      .from("debts")
      .update({ status: newDebtStatus, updated_at: new Date().toISOString() })
      .eq("id", payment.debtId);

    if (debtUpdateError) {
      throw new Error(`Failed to update debt status: ${debtUpdateError.message}`);
    }

    return {
      payment: toDomain(updatedPayment as PaymentRow),
      debtStatus: newDebtStatus,
    };
  }
}
