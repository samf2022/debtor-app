import { SupabaseClient } from "@supabase/supabase-js";
import { CustomerRepository } from "@/application/ports/customer-repository";
import { Customer, CreateCustomerInput } from "@/domain/entities/customer";

interface CustomerRow {
  id: string;
  org_id: string;
  name: string;
  phone: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

function toDomain(row: CustomerRow): Customer {
  return {
    id: row.id,
    orgId: row.org_id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export class CustomerRepositorySupabase implements CustomerRepository {
  constructor(private client: SupabaseClient) {}

  async findAll(orgId: string, search?: string): Promise<Customer[]> {
    let query = this.client
      .from("customers")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });

    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      query = query.or(`name.ilike.${searchTerm},phone.ilike.${searchTerm}`);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch customers: ${error.message}`);
    }

    return (data as CustomerRow[]).map(toDomain);
  }

  async findById(orgId: string, id: string): Promise<Customer | null> {
    const { data, error } = await this.client
      .from("customers")
      .select("*")
      .eq("org_id", orgId)
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch customer: ${error.message}`);
    }

    return toDomain(data as CustomerRow);
  }

  async create(orgId: string, input: CreateCustomerInput): Promise<Customer> {
    const { data, error } = await this.client
      .from("customers")
      .insert({
        org_id: orgId,
        name: input.name,
        phone: input.phone,
        email: input.email || null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create customer: ${error.message}`);
    }

    return toDomain(data as CustomerRow);
  }
}
