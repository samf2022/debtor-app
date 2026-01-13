import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { PaymentRepositorySupabase } from "@/infrastructure/supabase/repositories/payment-repository-supabase";
import { rejectPayment } from "@/application/use-cases/reject-payment";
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

// POST /api/payments/:id/reject
export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const client = getServiceClient();
    const repository = new PaymentRepositorySupabase(client);

    const payment = await rejectPayment(scope, repository, id);

    return successResponse(payment);
  } catch (error) {
    console.error("Error rejecting payment:", error);
    if (error instanceof Error && error.message.includes("no encontrad")) {
      return notFoundResponse(error.message);
    }
    return internalErrorResponse();
  }
}
