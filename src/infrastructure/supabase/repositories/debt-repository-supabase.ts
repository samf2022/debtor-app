import { SupabaseClient } from "@supabase/supabase-js";
import { DebtRepository } from "@/application/ports/debt-repository";
import { Debt, CreateDebtInput } from "@/domain/entities/debt";
import { DebtStatus } from "@/domain/value-objects/currency";

interface DebtRow {
  id: string;
  org_id: string;
  customer_id: string;
  amount_usd: number;
  amount_bs: number;
  exchange_rate: number;
  due_date: string | null;
  status: DebtStatus;
  description: string | null;
  created_at: string;
  updated_at: string;
}

function toDomain(row: DebtRow): Debt {
  return {
    id: row.id,
    orgId: row.org_id,
    customerId: row.customer_id,
    amountUsd: row.amount_usd,
    amountBs: row.amount_bs,
    exchangeRate: row.exchange_rate,
    dueDate: row.due_date ? new Date(row.due_date) : null,
    status: row.status,
    description: row.description,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export class DebtRepositorySupabase implements DebtRepository {
  constructor(private client: SupabaseClient) {}

  async findByCustomer(
    orgId: string,
    customerId: string,
    status?: DebtStatus
  ): Promise<Debt[]> {
    let query = this.client
      .from("debts")
      .select("*")
      .eq("org_id", orgId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch debts: ${error.message}`);
    }

    return (data as DebtRow[]).map(toDomain);
  }

  async findById(orgId: string, id: string): Promise<Debt | null> {
    const { data, error } = await this.client
      .from("debts")
      .select("*")
      .eq("org_id", orgId)
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch debt: ${error.message}`);
    }

    return toDomain(data as DebtRow);
  }

  async create(
    orgId: string,
    input: CreateDebtInput,
    exchangeRate: number
  ): Promise<Debt> {
    // Calculate amounts based on base currency
    let amountUsd: number;
    let amountBs: number;

    if (input.baseCurrency === "usd") {
      amountUsd = input.amount;
      amountBs = input.amount * exchangeRate;
    } else {
      amountBs = input.amount;
      amountUsd = input.amount / exchangeRate;
    }

    const { data, error } = await this.client
      .from("debts")
      .insert({
        org_id: orgId,
        customer_id: input.customerId,
        amount_usd: amountUsd,
        amount_bs: amountBs,
        exchange_rate: exchangeRate,
        due_date: input.dueDate?.toISOString() || null,
        status: "pending",
        description: input.description || null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create debt: ${error.message}`);
    }

    return toDomain(data as DebtRow);
  }

  async updateStatus(orgId: string, id: string, status: DebtStatus): Promise<Debt> {
    const { data, error } = await this.client
      .from("debts")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("org_id", orgId)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update debt status: ${error.message}`);
    }

    return toDomain(data as DebtRow);
  }
}
