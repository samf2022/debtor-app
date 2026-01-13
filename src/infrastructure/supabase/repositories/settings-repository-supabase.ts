import { SupabaseClient } from "@supabase/supabase-js";
import { SettingsRepository } from "@/application/ports/settings-repository";
import { Settings } from "@/domain/entities/settings";

interface SettingsRow {
  id: string;
  org_id: string;
  bcv_rate: number;
  updated_at: string;
}

function toDomain(row: SettingsRow): Settings {
  return {
    id: row.id,
    orgId: row.org_id,
    bcvRate: row.bcv_rate,
    updatedAt: new Date(row.updated_at),
  };
}

export class SettingsRepositorySupabase implements SettingsRepository {
  constructor(private client: SupabaseClient) {}

  async findByOrg(orgId: string): Promise<Settings | null> {
    const { data, error } = await this.client
      .from("settings")
      .select("*")
      .eq("org_id", orgId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch settings: ${error.message}`);
    }

    return toDomain(data as SettingsRow);
  }

  async updateBcvRate(orgId: string, bcvRate: number): Promise<Settings> {
    const { data, error } = await this.client
      .from("settings")
      .update({ bcv_rate: bcvRate, updated_at: new Date().toISOString() })
      .eq("org_id", orgId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update BCV rate: ${error.message}`);
    }

    return toDomain(data as SettingsRow);
  }
}
