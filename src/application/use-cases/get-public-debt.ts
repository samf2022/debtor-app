import { SupabaseClient } from "@supabase/supabase-js";
import { PublicDebtDTO } from "@/application/dtos/public-debt.dto";
import { DebtStatus } from "@/domain/value-objects/currency";

interface DebtWithOrgRow {
  id: string;
  org_id: string;
  amount_usd: number;
  amount_bs: number;
  status: DebtStatus;
  description: string | null;
  organizations: {
    name: string;
  } | null;
}

interface SettingsRow {
  bcv_rate: number;
}

export async function getPublicDebt(
  client: SupabaseClient,
  debtId: string
): Promise<PublicDebtDTO | null> {
  // Fetch debt with organization name (no customer PII)
  const { data: debt, error: debtError } = await client
    .from("debts")
    .select(
      `
      id,
      org_id,
      amount_usd,
      amount_bs,
      status,
      description,
      organizations (
        name
      )
    `
    )
    .eq("id", debtId)
    .single();

  if (debtError) {
    if (debtError.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch debt: ${debtError.message}`);
  }

  const debtRow = debt as unknown as DebtWithOrgRow;

  if (!debtRow.organizations) {
    throw new Error("Organization not found for debt");
  }

  // Fetch current BCV rate from org settings
  const { data: settings, error: settingsError } = await client
    .from("settings")
    .select("bcv_rate")
    .eq("org_id", debtRow.org_id)
    .single();

  if (settingsError) {
    throw new Error(`Failed to fetch settings: ${settingsError.message}`);
  }

  const settingsRow = settings as SettingsRow;

  return {
    id: debtRow.id,
    orgName: debtRow.organizations.name,
    amountUsd: debtRow.amount_usd,
    amountBs: debtRow.amount_bs,
    bcvRate: settingsRow.bcv_rate,
    status: debtRow.status,
    description: debtRow.description,
  };
}
