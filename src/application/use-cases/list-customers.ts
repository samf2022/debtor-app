import { CustomerRepository } from "@/application/ports/customer-repository";
import { CustomerDTO, CustomersListDTO } from "@/application/dtos/customer.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

function toDTO(customer: { id: string; name: string; phone: string; email: string | null; createdAt: Date }): CustomerDTO {
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    createdAt: customer.createdAt.toISOString(),
  };
}

export async function listCustomers(
  scope: AuthScope,
  repository: CustomerRepository,
  search?: string
): Promise<CustomersListDTO> {
  const customers = await repository.findAll(scope.orgId, search);

  return {
    customers: customers.map(toDTO),
    total: customers.length,
  };
}
