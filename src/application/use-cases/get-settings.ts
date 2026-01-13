import { SettingsRepository } from "@/application/ports/settings-repository";
import { SettingsDTO } from "@/application/dtos/settings.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export async function getSettings(
  scope: AuthScope,
  repository: SettingsRepository
): Promise<SettingsDTO | null> {
  const settings = await repository.findByOrg(scope.orgId);

  if (!settings) {
    return null;
  }

  return {
    bcvRate: settings.bcvRate,
    updatedAt: settings.updatedAt.toISOString(),
  };
}
