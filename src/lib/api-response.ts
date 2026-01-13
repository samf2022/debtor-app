import { NextResponse } from "next/server";
import { ZodError } from "zod";

export interface ApiSuccessResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function successResponse<T>(data: T, meta?: Record<string, unknown>) {
  const response: ApiSuccessResponse<T> = { data };
  if (meta) {
    response.meta = meta;
  }
  return NextResponse.json(response);
}

export function errorResponse(
  code: string,
  message: string,
  status: number = 400,
  details?: unknown
) {
  const response: ApiErrorResponse = {
    error: { code, message },
  };
  if (details) {
    response.error.details = details;
  }
  return NextResponse.json(response, { status });
}

export function validationErrorResponse(error: ZodError) {
  return errorResponse(
    "VALIDATION_ERROR",
    "Los datos enviados no son válidos",
    400,
    error.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }))
  );
}

export function unauthorizedResponse(message = "No autorizado") {
  return errorResponse("UNAUTHORIZED", message, 401);
}

export function notFoundResponse(message = "Recurso no encontrado") {
  return errorResponse("NOT_FOUND", message, 404);
}

export function internalErrorResponse(message = "Error interno del servidor") {
  return errorResponse("INTERNAL_ERROR", message, 500);
}
