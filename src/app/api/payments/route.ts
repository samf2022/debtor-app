import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { PaymentRepositorySupabase } from "@/infrastructure/supabase/repositories/payment-repository-supabase";
import { listPayments } from "@/application/use-cases/list-payments";
import { PaymentStatus } from "@/domain/value-objects/payment-status";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  internalErrorResponse,
} from "@/lib/api-response";

// GET /api/payments?status=pending_verification|confirmed|rejected
export async function GET(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status") as PaymentStatus | null;

    const client = getServiceClient();
    const repository = new PaymentRepositorySupabase(client);

    const result = await listPayments(scope, repository, status || undefined);

    return successResponse(result.payments, { total: result.total });
  } catch (error) {
    console.error("Error listing payments:", error);
    return internalErrorResponse();
  }
}
