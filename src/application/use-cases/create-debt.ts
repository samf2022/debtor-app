import { DebtRepository } from "@/application/ports/debt-repository";
import { SettingsRepository } from "@/application/ports/settings-repository";
import { CreateDebtDTO, DebtDTO } from "@/application/dtos/debt.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export async function createDebt(
  scope: AuthScope,
  debtRepository: DebtRepository,
  settingsRepository: SettingsRepository,
  input: CreateDebtDTO
): Promise<DebtDTO> {
  // Get current BCV rate from settings
  const settings = await settingsRepository.findByOrg(scope.orgId);
  if (!settings || settings.bcvRate <= 0) {
    throw new Error("Debe configurar la tasa BCV antes de crear deudas");
  }

  const exchangeRate = settings.bcvRate;

  const debt = await debtRepository.create(
    scope.orgId,
    {
      customerId: input.customerId,
      baseCurrency: input.baseCurrency,
      amount: input.amount,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      description: input.description || null,
    },
    exchangeRate
  );

  return {
    id: debt.id,
    customerId: debt.customerId,
    amountUsd: debt.amountUsd,
    amountBs: debt.amountBs,
    exchangeRate: debt.exchangeRate,
    dueDate: debt.dueDate?.toISOString() || null,
    status: debt.status,
    description: debt.description,
    createdAt: debt.createdAt.toISOString(),
  };
}
