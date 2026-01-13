import { Customer, CreateCustomerInput } from "@/domain/entities/customer";

export interface CustomerRepository {
  findAll(orgId: string, search?: string): Promise<Customer[]>;
  findById(orgId: string, id: string): Promise<Customer | null>;
  create(orgId: string, input: CreateCustomerInput): Promise<Customer>;
}
