import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { getPublicDebt } from "@/application/use-cases/get-public-debt";
import {
  successResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ debtId: string }>;
}

// GET /api/public/debts/:debtId
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { debtId } = await params;

    // Validate UUID format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(debtId)) {
      return notFoundResponse("Deuda no encontrada");
    }

    const client = getServiceClient();
    const debt = await getPublicDebt(client, debtId);

    if (!debt) {
      return notFoundResponse("Deuda no encontrada");
    }

    return successResponse(debt);
  } catch (error) {
    console.error("Error fetching public debt:", error);
    return internalErrorResponse();
  }
}
