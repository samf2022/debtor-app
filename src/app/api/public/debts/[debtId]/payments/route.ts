import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { reportPaymentSchema } from "@/application/dtos/public-debt.dto";
import { reportPayment } from "@/application/use-cases/report-payment";
import { getReceiptSignedUrl } from "@/application/use-cases/upload-receipt";
import {
  successResponse,
  notFoundResponse,
  validationErrorResponse,
  internalErrorResponse,
} from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ debtId: string }>;
}

// POST /api/public/debts/:debtId/payments
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { debtId } = await params;

    // Validate UUID format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(debtId)) {
      return notFoundResponse("Deuda no encontrada");
    }

    const body = await request.json();
    const validation = reportPaymentSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(validation.error);
    }

    const client = getServiceClient();

    // Get debt to retrieve orgId
    const { data: debt, error: debtError } = await client
      .from("debts")
      .select("id, org_id")
      .eq("id", debtId)
      .single();

    if (debtError || !debt) {
      return notFoundResponse("Deuda no encontrada");
    }

    // Convert receipt path to signed URL if provided
    let receiptUrl: string | null = null;
    if (validation.data.receiptPath) {
      receiptUrl = await getReceiptSignedUrl(client, validation.data.receiptPath);
    }

    const result = await reportPayment(client, {
      debtId,
      orgId: debt.org_id,
      amount: validation.data.amount,
      currency: validation.data.currency,
      paymentMethod: validation.data.paymentMethod,
      reference: validation.data.reference || null,
      receiptUrl,
    });

    return successResponse(result);
  } catch (error) {
    console.error("Error reporting payment:", error);
    if (error instanceof Error) {
      if (error.message.includes("no encontrada") || error.message.includes("pagada")) {
        return notFoundResponse(error.message);
      }
    }
    return internalErrorResponse();
  }
}
