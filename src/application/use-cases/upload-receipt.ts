import { SupabaseClient } from "@supabase/supabase-js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export interface UploadReceiptInput {
  file: File;
  debtId: string;
}

export interface UploadReceiptResult {
  path: string;
}

export async function uploadReceipt(
  client: SupabaseClient,
  input: UploadReceiptInput
): Promise<UploadReceiptResult> {
  // Validate file type
  if (!ALLOWED_TYPES.includes(input.file.type)) {
    throw new Error(
      "Tipo de archivo no permitido. Use JPG, PNG, WebP o PDF."
    );
  }

  // Validate file size
  if (input.file.size > MAX_SIZE) {
    throw new Error("El archivo es demasiado grande. Máximo 5MB.");
  }

  // Generate unique filename
  const ext = input.file.name.split(".").pop() || "jpg";
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const filename = `receipts/${input.debtId}/${timestamp}-${random}.${ext}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await client.storage
    .from("receipts")
    .upload(filename, input.file, {
      contentType: input.file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Error al subir archivo: ${uploadError.message}`);
  }

  return {
    path: filename,
  };
}

export async function getReceiptSignedUrl(
  client: SupabaseClient,
  path: string
): Promise<string> {
  const { data, error } = await client.storage
    .from("receipts")
    .createSignedUrl(path, 60 * 60); // 1 hour

  if (error) {
    throw new Error(`Error al generar URL: ${error.message}`);
  }

  return data.signedUrl;
}
