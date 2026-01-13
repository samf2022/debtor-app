export interface Customer {
  id: string;
  orgId: string;
  name: string;
  phone: string;
  email: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string | null;
}
