import { Settings } from "@/domain/entities/settings";

export interface SettingsRepository {
  findByOrg(orgId: string): Promise<Settings | null>;
  updateBcvRate(orgId: string, bcvRate: number): Promise<Settings>;
}
