import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { CustomerRepositorySupabase } from "@/infrastructure/supabase/repositories/customer-repository-supabase";
import { getCustomer } from "@/application/use-cases/get-customer";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/customers/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const client = getServiceClient();
    const repository = new CustomerRepositorySupabase(client);

    const customer = await getCustomer(scope, repository, id);

    if (!customer) {
      return notFoundResponse("Cliente no encontrado");
    }

    return successResponse(customer);
  } catch (error) {
    console.error("Error fetching customer:", error);
    return internalErrorResponse();
  }
}
