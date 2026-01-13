import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { PaymentRepositorySupabase } from "@/infrastructure/supabase/repositories/payment-repository-supabase";
import { confirmPayment } from "@/application/use-cases/confirm-payment";
import { confirmPaymentSchema } from "@/application/dtos/payment.dto";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST /api/payments/:id/confirm
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    // Parse optional body for overrides
    let input;
    try {
      const body = await request.json();
      const validation = confirmPaymentSchema.safeParse(body);
      if (!validation.success) {
        return validationErrorResponse(validation.error);
      }
      input = validation.data;
    } catch {
      // No body provided, which is fine
      input = undefined;
    }

    const client = getServiceClient();
    const repository = new PaymentRepositorySupabase(client);

    const result = await confirmPayment(scope, repository, id, input);

    return successResponse(result);
  } catch (error) {
    console.error("Error confirming payment:", error);
    if (error instanceof Error && error.message.includes("no encontrad")) {
      return notFoundResponse(error.message);
    }
    return internalErrorResponse();
  }
}
