import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { SettingsRepositorySupabase } from "@/infrastructure/supabase/repositories/settings-repository-supabase";
import { getSettings } from "@/application/use-cases/get-settings";
import { updateSettingsSchema } from "@/application/dtos/settings.dto";
import { getAuthScope } from "@/lib/auth-context";
import {
  successResponse,
  unauthorizedResponse,
  notFoundResponse,
  validationErrorResponse,
  internalErrorResponse,
} from "@/lib/api-response";

// GET /api/settings
export async function GET() {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const client = getServiceClient();
    const repository = new SettingsRepositorySupabase(client);

    const settings = await getSettings(scope, repository);

    if (!settings) {
      return notFoundResponse("Configuración no encontrada");
    }

    return successResponse(settings);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return internalErrorResponse();
  }
}

// PATCH /api/settings
export async function PATCH(request: NextRequest) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const validation = updateSettingsSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(validation.error);
    }

    const client = getServiceClient();
    const repository = new SettingsRepositorySupabase(client);

    const settings = await repository.updateBcvRate(scope.orgId, validation.data.bcvRate);

    return successResponse({
      bcvRate: settings.bcvRate,
      updatedAt: settings.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Error updating settings:", error);
    return internalErrorResponse();
  }
}
