import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { DebtRepositorySupabase } from "@/infrastructure/supabase/repositories/debt-repository-supabase";
import { SettingsRepositorySupabase } from "@/infrastructure/supabase/repositories/settings-repository-supabase";
import { listDebts } from "@/application/use-cases/list-debts";
import { createDebt } from "@/application/use-cases/create-debt";
import { createDebtSchema } from "@/application/dtos/debt.dto";
import { DebtStatus } from "@/domain/value-objects/currency";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
  internalErrorResponse,
  errorResponse,
} from "@/lib/api-response";

// GET /api/debts?customer_id=...&status=...
export async function GET(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const searchParams = request.nextUrl.searchParams;
    const customerId = searchParams.get("customer_id");
    const status = searchParams.get("status") as DebtStatus | null;

    if (!customerId) {
      return errorResponse("VALIDATION_ERROR", "customer_id es requerido", 400);
    }

    const client = getServiceClient();
    const repository = new DebtRepositorySupabase(client);

    const result = await listDebts(
      scope,
      repository,
      customerId,
      status || undefined
    );

    return successResponse(result.debts, { total: result.total });
  } catch (error) {
    console.error("Error listing debts:", error);
    return internalErrorResponse();
  }
}

// POST /api/debts
export async function POST(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const validation = createDebtSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(validation.error);
    }

    const client = getServiceClient();
    const debtRepository = new DebtRepositorySupabase(client);
    const settingsRepository = new SettingsRepositorySupabase(client);

    const debt = await createDebt(
      scope,
      debtRepository,
      settingsRepository,
      validation.data
    );

    return successResponse(debt);
  } catch (error) {
    console.error("Error creating debt:", error);
    if (error instanceof Error && error.message.includes("tasa BCV")) {
      return errorResponse("BCV_RATE_NOT_SET", error.message, 400);
    }
    return internalErrorResponse();
  }
}
