import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { DebtRepositorySupabase } from "@/infrastructure/supabase/repositories/debt-repository-supabase";
import { CustomerRepositorySupabase } from "@/infrastructure/supabase/repositories/customer-repository-supabase";
import { SettingsRepositorySupabase } from "@/infrastructure/supabase/repositories/settings-repository-supabase";
import { sendWhatsAppReminder } from "@/application/use-cases/send-whatsapp-reminder";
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

// POST /api/debts/:id/send-whatsapp
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const scope = await getAuthScope();
    if (!scope) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    const client = getServiceClient();
    const debtRepository = new DebtRepositorySupabase(client);
    const customerRepository = new CustomerRepositorySupabase(client);
    const settingsRepository = new SettingsRepositorySupabase(client);

    // Get base URL from request or env
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

    const result = await sendWhatsAppReminder(
      scope,
      debtRepository,
      customerRepository,
      settingsRepository,
      id,
      baseUrl
    );

    return successResponse(result);
  } catch (error) {
    console.error("Error generating WhatsApp link:", error);
    if (error instanceof Error) {
      if (error.message.includes("no encontrad")) {
        return notFoundResponse(error.message);
      }
    }
    return internalErrorResponse();
  }
}
