"use client";

import { X, ExternalLink, Check, XCircle, FileText, User } from "lucide-react";
import { useConfirmPayment, useRejectPayment } from "@/hooks/use-payments";
import { useToast } from "@/components/ui/toast";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { MoneyDisplay } from "@/components/ui/money-display";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  PaymentWithDebtDTO,
  paymentMethodLabels,
} from "@/application/dtos/payment.dto";
import { DebtStatus } from "@/domain/value-objects/currency";

interface PaymentDetailModalProps {
  payment: PaymentWithDebtDTO;
  bcvRate?: number;
  onClose: () => void;
}

export function PaymentDetailModal({
  payment,
  bcvRate,
  onClose,
}: PaymentDetailModalProps) {
  const { showToast } = useToast();
  const confirmPayment = useConfirmPayment();
  const rejectPayment = useRejectPayment();

  const isPending = payment.status === "pending_verification";

  const handleConfirm = async () => {
    try {
      const result = await confirmPayment.mutateAsync({
        paymentId: payment.id,
      });
      showToast(
        `Pago confirmado. Deuda: ${result.debtStatus === "paid" ? "Pagada" : result.debtStatus === "partial" ? "Parcial" : "Pendiente"}`,
        "success"
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Error al confirmar pago",
        "error"
      );
    }
  };

  const handleReject = async () => {
    try {
      await rejectPayment.mutateAsync(payment.id);
      showToast("Pago rechazado", "success");
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Error al rechazar pago",
        "error"
      );
    }
  };

  const amountDisplay =
    payment.currency === "usd"
      ? { usd: payment.amount, bs: payment.amount * (bcvRate || 1) }
      : { usd: payment.amount / (bcvRate || 1), bs: payment.amount };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              Detalle del Pago
            </h2>
            <PaymentStatusBadge status={payment.status} />
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6 px-6 py-4">
          {/* Payment Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-500">
              Información del Pago
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Monto reportado</p>
                <MoneyDisplay
                  amountUsd={amountDisplay.usd}
                  amountBs={amountDisplay.bs}
                  size="md"
                />
              </div>

              <div>
                <p className="text-xs text-gray-500">Método de pago</p>
                <p className="font-medium text-gray-900">
                  {paymentMethodLabels[payment.paymentMethod]}
                </p>
              </div>

              {payment.reference && (
                <div>
                  <p className="text-xs text-gray-500">Referencia</p>
                  <p className="font-medium text-gray-900">{payment.reference}</p>
                </div>
              )}

              <div>
                <p className="text-xs text-gray-500">Fecha</p>
                <p className="font-medium text-gray-900">
                  {new Date(payment.createdAt).toLocaleDateString("es-VE", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {/* Receipt Link */}
            {payment.receiptUrl && (
              <div>
                <p className="mb-2 text-xs text-gray-500">Comprobante</p>
                <a
                  href={payment.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-blue-600 hover:bg-gray-100"
                >
                  <FileText className="h-4 w-4" />
                  Ver comprobante
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {/* Debt Info */}
          <div className="space-y-4 rounded-lg bg-gray-50 p-4">
            <h3 className="flex items-center gap-2 text-sm font-medium text-gray-500">
              <User className="h-4 w-4" />
              Deuda Asociada
            </h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-medium text-gray-900">
                  {payment.debt.customerName}
                </p>
                <StatusBadge status={payment.debt.status as DebtStatus} />
              </div>

              <div className="text-sm">
                <span className="text-gray-500">Monto total:</span>{" "}
                <span className="font-medium">
                  ${payment.debt.amountUsd.toFixed(2)} USD
                </span>
                <span className="mx-1 text-gray-400">|</span>
                <span className="text-gray-500">
                  Bs{" "}
                  {payment.debt.amountBs.toLocaleString("es-VE", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        {isPending && (
          <div className="flex gap-3 border-t border-gray-200 px-6 py-4">
            <button
              onClick={handleConfirm}
              disabled={confirmPayment.isPending || rejectPayment.isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {confirmPayment.isPending ? "Confirmando..." : "Confirmar"}
            </button>
            <button
              onClick={handleReject}
              disabled={confirmPayment.isPending || rejectPayment.isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              {rejectPayment.isPending ? "Rechazando..." : "Rechazar"}
            </button>
          </div>
        )}

        {/* Close Button for non-pending */}
        {!isPending && (
          <div className="border-t border-gray-200 px-6 py-4">
            <button
              onClick={onClose}
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
