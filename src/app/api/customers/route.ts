import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { CustomerRepositorySupabase } from "@/infrastructure/supabase/repositories/customer-repository-supabase";
import { listCustomers } from "@/application/use-cases/list-customers";
import { createCustomer } from "@/application/use-cases/create-customer";
import { createCustomerSchema } from "@/application/dtos/customer.dto";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
  internalErrorResponse,
} from "@/lib/api-response";

// GET /api/customers?search=
export async function GET(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || undefined;

    const client = getServiceClient();
    const repository = new CustomerRepositorySupabase(client);

    const result = await listCustomers(scope, repository, search);

    return successResponse(result.customers, { total: result.total });
  } catch (error) {
    console.error("Error listing customers:", error);
    return internalErrorResponse();
  }
}

// POST /api/customers
export async function POST(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const validation = createCustomerSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(validation.error);
    }

    const client = getServiceClient();
    const repository = new CustomerRepositorySupabase(client);

    const customer = await createCustomer(scope, repository, validation.data);

    return successResponse(customer);
  } catch (error) {
    console.error("Error creating customer:", error);
    return internalErrorResponse();
  }
}
