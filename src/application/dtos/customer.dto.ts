import { z } from "zod";

export const createCustomerSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100),
  phone: z
    .string()
    .min(1, "El teléfono es requerido")
    .regex(/^\+?[1-9]\d{6,14}$/, "Formato de teléfono inválido (ej: +584121234567)"),
  email: z.string().email("Email inválido").nullish().or(z.literal("")),
});

export type CreateCustomerDTO = z.infer<typeof createCustomerSchema>;

export interface CustomerDTO {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
}

export interface CustomersListDTO {
  customers: CustomerDTO[];
  total: number;
}
