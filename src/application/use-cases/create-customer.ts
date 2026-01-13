import { CustomerRepository } from "@/application/ports/customer-repository";
import { CreateCustomerDTO, CustomerDTO } from "@/application/dtos/customer.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export async function createCustomer(
  scope: AuthScope,
  repository: CustomerRepository,
  input: CreateCustomerDTO
): Promise<CustomerDTO> {
  const customer = await repository.create(scope.orgId, {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
  });

  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    createdAt: customer.createdAt.toISOString(),
  };
}
