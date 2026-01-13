import { NextRequest } from "next/server";
import { getServiceClient } from "@/infrastructure/supabase/config/client";
import { uploadReceipt } from "@/application/use-cases/upload-receipt";
import {
  successResponse,
  validationErrorResponse,
  internalErrorResponse,
} from "@/lib/api-response";
import { ZodError, z } from "zod";

// POST /api/public/uploads/receipt
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const debtId = formData.get("debtId") as string | null;

    // Validate inputs
    if (!file) {
      return validationErrorResponse(
        new ZodError([
          {
            code: "custom",
            path: ["file"],
            message: "Se requiere un archivo",
          },
        ])
      );
    }

    if (!debtId) {
      return validationErrorResponse(
        new ZodError([
          {
            code: "custom",
            path: ["debtId"],
            message: "Se requiere el ID de la deuda",
          },
        ])
      );
    }

    // Validate UUID format
    const uuidSchema = z.string().uuid();
    const uuidResult = uuidSchema.safeParse(debtId);
    if (!uuidResult.success) {
      return validationErrorResponse(
        new ZodError([
          {
            code: "custom",
            path: ["debtId"],
            message: "ID de deuda inválido",
          },
        ])
      );
    }

    const client = getServiceClient();

    // Verify debt exists
    const { data: debt, error: debtError } = await client
      .from("debts")
      .select("id")
      .eq("id", debtId)
      .single();

    if (debtError || !debt) {
      return validationErrorResponse(
        new ZodError([
          {
            code: "custom",
            path: ["debtId"],
            message: "Deuda no encontrada",
          },
        ])
      );
    }

    const result = await uploadReceipt(client, { file, debtId });

    return successResponse({ path: result.path });
  } catch (error) {
    console.error("Error uploading receipt:", error);
    if (error instanceof Error) {
      return validationErrorResponse(
        new ZodError([
          {
            code: "custom",
            path: ["file"],
            message: error.message,
          },
        ])
      );
    }
    return internalErrorResponse();
  }
}
