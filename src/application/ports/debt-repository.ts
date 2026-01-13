import { Debt, CreateDebtInput } from "@/domain/entities/debt";
import { DebtStatus } from "@/domain/value-objects/currency";

export interface DebtRepository {
  findByCustomer(orgId: string, customerId: string, status?: DebtStatus): Promise<Debt[]>;
  findById(orgId: string, id: string): Promise<Debt | null>;
  create(orgId: string, input: CreateDebtInput, exchangeRate: number): Promise<Debt>;
  updateStatus(orgId: string, id: string, status: DebtStatus): Promise<Debt>;
}
