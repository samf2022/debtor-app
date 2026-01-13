import { DebtRepository } from "@/application/ports/debt-repository";
import { DebtDTO, DebtsListDTO } from "@/application/dtos/debt.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";
import { DebtStatus } from "@/domain/value-objects/currency";
import { Debt } from "@/domain/entities/debt";

function toDTO(debt: Debt): DebtDTO {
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

export async function listDebts(
  scope: AuthScope,
  repository: DebtRepository,
  customerId: string,
  status?: DebtStatus
): Promise<DebtsListDTO> {
  const debts = await repository.findByCustomer(scope.orgId, customerId, status);

  return {
    debts: debts.map(toDTO),
    total: debts.length,
  };
}
