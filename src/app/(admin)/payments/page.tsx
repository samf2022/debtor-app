"use client";

import { useState } from "react";
import { CreditCard, ExternalLink } from "lucide-react";
import { usePayments } from "@/hooks/use-payments";
import { useSettings } from "@/hooks/use-settings";
import { PageLoading } from "@/components/ui/loading";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { PaymentStatusBadge } from "@/components/ui/payment-status-badge";
import { MoneyDisplayInline } from "@/components/ui/money-display";
import { PaymentDetailModal } from "./payment-detail-modal";
import { PaymentWithDebtDTO, paymentMethodLabels, paymentStatusLabels } from "@/application/dtos/payment.dto";
import { PaymentStatus } from "@/domain/value-objects/payment-status";
import { cn } from "@/lib/utils";

const statusTabs: { value: PaymentStatus; label: string }[] = [
  { value: "pending_verification", label: "Pendientes" },
  { value: "confirmed", label: "Confirmados" },
  { value: "rejected", label: "Rechazados" },
];

export default function PaymentsPage() {
  const [statusFilter, setStatusFilter] = useState<PaymentStatus>("pending_verification");
  const [selectedPayment, setSelectedPayment] = useState<PaymentWithDebtDTO | null>(null);

  const { data: payments, isLoading, isError, refetch } = usePayments(statusFilter);
  const { data: settings } = useSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pagos</h1>
        <p className="text-sm text-gray-500">
          Valida los pagos reportados por tus clientes
        </p>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-gray-200 pb-4">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={cn(
              "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              statusFilter === tab.value
                ? "bg-blue-100 text-blue-700"
                : "text-gray-600 hover:bg-gray-100"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* BCV Rate Info */}
      {settings && (
        <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-700">
          Tasa BCV hoy: <span className="font-semibold">{settings.bcvRate.toFixed(2)} Bs/$</span>
        </div>
      )}

      {/* Payments List */}
      {isLoading ? (
        <PageLoading message="Cargando pagos..." />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !payments || payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6 text-gray-400" />}
          title={`No hay pagos ${paymentStatusLabels[statusFilter].toLowerCase()}`}
          description={
            statusFilter === "pending_verification"
              ? "Los pagos reportados por tus clientes aparecerán aquí para su validación."
              : `No hay pagos con estado "${paymentStatusLabels[statusFilter].toLowerCase()}".`
          }
        />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <PaymentCard
              key={payment.id}
              payment={payment}
              bcvRate={settings?.bcvRate}
              onClick={() => setSelectedPayment(payment)}
            />
          ))}
        </div>
      )}

      {/* Payment Detail Modal */}
      {selectedPayment && (
        <PaymentDetailModal
          payment={selectedPayment}
          bcvRate={settings?.bcvRate}
          onClose={() => setSelectedPayment(null)}
        />
      )}
    </div>
  );
}

interface PaymentCardProps {
  payment: PaymentWithDebtDTO;
  bcvRate?: number;
  onClick: () => void;
}

function PaymentCard({ payment, bcvRate, onClick }: PaymentCardProps) {
  const amountDisplay =
    payment.currency === "usd"
      ? { usd: payment.amount, bs: payment.amount * (bcvRate || 1) }
      : { usd: payment.amount / (bcvRate || 1), bs: payment.amount };

  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:bg-gray-50"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <PaymentStatusBadge status={payment.status} />
            <span className="text-xs text-gray-500">
              {new Date(payment.createdAt).toLocaleDateString("es-VE", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          <div>
            <p className="font-medium text-gray-900">{payment.debt.customerName}</p>
            <p className="text-sm text-gray-500">
              {paymentMethodLabels[payment.paymentMethod]}
              {payment.reference && ` • Ref: ${payment.reference}`}
            </p>
          </div>

          <MoneyDisplayInline amountUsd={amountDisplay.usd} amountBs={amountDisplay.bs} />
        </div>

        <div className="flex items-center gap-2">
          {payment.receiptUrl && (
            <span className="text-xs text-blue-600">
              <ExternalLink className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
