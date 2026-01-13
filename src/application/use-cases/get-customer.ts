import { CustomerRepository } from "@/application/ports/customer-repository";
import { CustomerDTO } from "@/application/dtos/customer.dto";
import { AuthScope } from "@/domain/value-objects/auth-scope";

export async function getCustomer(
  scope: AuthScope,
  repository: CustomerRepository,
  customerId: string
): Promise<CustomerDTO | null> {
  const customer = await repository.findById(scope.orgId, customerId);

  if (!customer) {
    return null;
  }

  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    createdAt: customer.createdAt.toISOString(),
  };
}
