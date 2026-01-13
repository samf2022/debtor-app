"use client";

import { useState, useRef } from "react";
import { useParams } from "next/navigation";
import {
  CreditCard,
  DollarSign,
  Upload,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  X,
} from "lucide-react";
import { usePublicDebt, useReportPayment, useUploadReceipt } from "./use-public-payment";
import { cn } from "@/lib/utils";

type Currency = "usd" | "bs";
type PaymentMethod = "transfer" | "mobile_payment" | "cash" | "other";

const paymentMethodOptions: { value: PaymentMethod; label: string }[] = [
  { value: "transfer", label: "Transferencia Bancaria" },
  { value: "mobile_payment", label: "Pago Móvil" },
  { value: "cash", label: "Efectivo" },
  { value: "other", label: "Otro" },
];

export default function PayPortalPage() {
  const params = useParams();
  const debtId = params.debtId as string;

  const { data: debt, isLoading, isError } = usePublicDebt(debtId);
  const reportPayment = useReportPayment();
  const uploadReceipt = useUploadReceipt();

  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("usd");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("transfer");
  const [reference, setReference] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPath, setReceiptPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setReceiptFile(file);
    setError(null);

    try {
      const result = await uploadReceipt.mutateAsync({ file, debtId });
      setReceiptPath(result.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir archivo");
      setReceiptFile(null);
      setReceiptPath(null);
    }
  };

  const removeFile = () => {
    setReceiptFile(null);
    setReceiptPath(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError("Ingrese un monto válido mayor a 0");
      return;
    }

    if (!reference && !receiptPath) {
      setError("Debe proporcionar al menos una referencia o un comprobante");
      return;
    }

    try {
      await reportPayment.mutateAsync({
        debtId,
        amount: amountNum,
        currency,
        paymentMethod,
        reference: reference || null,
        receiptPath,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al reportar pago");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-2 text-sm text-gray-500">Cargando...</p>
        </div>
      </div>
    );
  }

  if (isError || !debt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-4 text-lg font-semibold text-gray-900">
            Deuda no encontrada
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            El enlace que utilizaste no es válido o la deuda ya no está disponible.
          </p>
        </div>
      </div>
    );
  }

  if (debt.status === "paid") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-sm">
          <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
          <h1 className="mt-4 text-lg font-semibold text-gray-900">
            Deuda Pagada
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Esta deuda ya ha sido pagada en su totalidad.
          </p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-sm">
          <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
          <h1 className="mt-4 text-lg font-semibold text-gray-900">
            Pago Reportado
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Tu pago ha sido enviado para verificación. El negocio lo revisará pronto.
          </p>
          <div className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-700">
            Estado: Pendiente de verificación
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-lg px-4">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
            <CreditCard className="h-6 w-6 text-blue-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">{debt.orgName}</h1>
          <p className="text-sm text-gray-500">Portal de Pago</p>
        </div>

        {/* Debt Summary Card */}
        <div className="mb-6 rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-medium text-gray-500">
            Resumen de Deuda
          </h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Monto en USD</span>
              <span className="text-lg font-bold text-gray-900">
                ${debt.amountUsd.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Equivalente en Bs</span>
              <span className="font-medium text-gray-700">
                Bs {debt.amountBs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded bg-blue-50 px-3 py-2 text-xs text-blue-700">
            Tasa BCV hoy: {debt.bcvRate.toFixed(2)} Bs/$
          </div>

          {debt.description && (
            <p className="mt-3 text-sm text-gray-500">
              <span className="font-medium">Descripción:</span> {debt.description}
            </p>
          )}

          {debt.status === "partial" && (
            <div className="mt-3 rounded bg-yellow-50 px-3 py-2 text-xs text-yellow-700">
              Esta deuda tiene pagos parciales registrados.
            </div>
          )}
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit} className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-sm font-medium text-gray-500">
            Reportar Pago
          </h2>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Amount */}
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Monto pagado *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    if (e.target.value === "" || /^\d*\.?\d*$/.test(e.target.value)) {
                      setAmount(e.target.value);
                    }
                  }}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="flex rounded-lg border border-gray-300">
                <button
                  type="button"
                  onClick={() => setCurrency("usd")}
                  className={cn(
                    "rounded-l-lg px-3 py-2 text-sm font-medium",
                    currency === "usd"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50"
                  )}
                >
                  USD
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("bs")}
                  className={cn(
                    "rounded-r-lg px-3 py-2 text-sm font-medium",
                    currency === "bs"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-600 hover:bg-gray-50"
                  )}
                >
                  Bs
                </button>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Método de pago *
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {paymentMethodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reference */}
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Referencia / Número de confirmación
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ej: 123456789"
              maxLength={100}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Receipt Upload */}
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Comprobante de pago
            </label>

            {receiptFile ? (
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
                <FileText className="h-5 w-5 text-gray-400" />
                <span className="flex-1 truncate text-sm text-gray-700">
                  {receiptFile.name}
                </span>
                {uploadReceipt.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                ) : receiptPath ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : null}
                <button
                  type="button"
                  onClick={removeFile}
                  className="rounded p-1 hover:bg-gray-200"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 p-4 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600">
                <Upload className="h-5 w-5" />
                <span>Subir imagen o PDF</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
            <p className="mt-1 text-xs text-gray-500">
              JPG, PNG, WebP o PDF. Máximo 5MB.
            </p>
          </div>

          <p className="mb-4 text-xs text-gray-500">
            * Debe proporcionar al menos una referencia o un comprobante.
          </p>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={reportPayment.isPending || uploadReceipt.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {reportPayment.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                Reportar Pago
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-gray-400">
          Sistema de Cobros
        </p>
      </div>
    </div>
  );
}
