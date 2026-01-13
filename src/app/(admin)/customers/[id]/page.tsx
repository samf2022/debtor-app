"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Phone,
  Mail,
  Plus,
  MessageCircle,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import { useCustomer } from "@/hooks/use-customers";
import { useDebts, useSendWhatsApp } from "@/hooks/use-debts";
import { useSettings } from "@/hooks/use-settings";
import { useToast } from "@/components/ui/toast";
import { PageLoading } from "@/components/ui/loading";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { MoneyDisplay } from "@/components/ui/money-display";
import { StatusBadge } from "@/components/ui/status-badge";
import { CreateDebtModal } from "./create-debt-modal";
import { DebtDTO, debtStatusLabels } from "@/application/dtos/debt.dto";
import { DebtStatus } from "@/domain/value-objects/currency";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

const statusFilters: { value: DebtStatus | "all"; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Pendientes" },
  { value: "partial", label: "Parciales" },
  { value: "paid", label: "Pagadas" },
];

export default function CustomerDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<DebtStatus | "all">("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [copiedDebtId, setCopiedDebtId] = useState<string | null>(null);

  const {
    data: customer,
    isLoading: customerLoading,
    isError: customerError,
    refetch: refetchCustomer,
  } = useCustomer(id);

  const {
    data: debts,
    isLoading: debtsLoading,
    isError: debtsError,
    refetch: refetchDebts,
  } = useDebts(id, statusFilter === "all" ? undefined : statusFilter);

  const { data: settings } = useSettings();
  const sendWhatsApp = useSendWhatsApp();

  const handleSendWhatsApp = async (debtId: string) => {
    try {
      const result = await sendWhatsApp.mutateAsync(debtId);
      window.open(result.waUrl, "_blank");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Error al generar enlace",
        "error"
      );
    }
  };

  const handleCopyLink = async (debtId: string) => {
    const url = `${window.location.origin}/pay/${debtId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedDebtId(debtId);
      showToast("Enlace copiado", "success");
      setTimeout(() => setCopiedDebtId(null), 2000);
    } catch {
      showToast("Error al copiar enlace", "error");
    }
  };

  if (customerLoading) {
    return <PageLoading message="Cargando cliente..." />;
  }

  if (customerError || !customer) {
    return (
      <ErrorState
        title="Cliente no encontrado"
        message="No se pudo cargar la información del cliente."
        onRetry={() => refetchCustomer()}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link
          href="/customers"
          className="mt-1 rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              {customer.phone}
            </span>
            {customer.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="h-4 w-4" />
                {customer.email}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* BCV Rate Info */}
      {settings && (
        <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
          Tasa BCV hoy: <span className="font-semibold">{settings.bcvRate.toFixed(2)} Bs/$</span>
        </div>
      )}

      {/* Debts Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Deudas</h2>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nueva deuda
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                statusFilter === filter.value
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Debts List */}
        {debtsLoading ? (
          <PageLoading message="Cargando deudas..." />
        ) : debtsError ? (
          <ErrorState onRetry={() => refetchDebts()} />
        ) : !debts || debts.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6 text-gray-400" />}
            title={
              statusFilter === "all"
                ? "No hay deudas"
                : `No hay deudas ${debtStatusLabels[statusFilter].toLowerCase()}`
            }
            description="Crea una nueva deuda para este cliente."
            action={
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Nueva deuda
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {debts.map((debt) => (
              <DebtCard
                key={debt.id}
                debt={debt}
                bcvRate={settings?.bcvRate}
                onSendWhatsApp={() => handleSendWhatsApp(debt.id)}
                onCopyLink={() => handleCopyLink(debt.id)}
                isCopied={copiedDebtId === debt.id}
                isWhatsAppLoading={sendWhatsApp.isPending}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Debt Modal */}
      <CreateDebtModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        customerId={id}
      />
    </div>
  );
}

interface DebtCardProps {
  debt: DebtDTO;
  bcvRate?: number;
  onSendWhatsApp: () => void;
  onCopyLink: () => void;
  isCopied: boolean;
  isWhatsAppLoading: boolean;
}

function DebtCard({
  debt,
  bcvRate,
  onSendWhatsApp,
  onCopyLink,
  isCopied,
  isWhatsAppLoading,
}: DebtCardProps) {
  // Calculate current amounts using today's rate if available
  const currentAmountBs = bcvRate ? debt.amountUsd * bcvRate : debt.amountBs;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <StatusBadge status={debt.status} />
            {debt.dueDate && (
              <span className="text-xs text-gray-500">
                Vence: {new Date(debt.dueDate).toLocaleDateString("es-VE")}
              </span>
            )}
          </div>

          <MoneyDisplay
            amountUsd={debt.amountUsd}
            amountBs={currentAmountBs}
            bcvRate={bcvRate}
            showRate={!!bcvRate && bcvRate !== debt.exchangeRate}
            size="md"
          />

          {debt.description && (
            <p className="text-sm text-gray-500">{debt.description}</p>
          )}

          <p className="text-xs text-gray-400">
            Tasa al crear: {debt.exchangeRate.toFixed(2)} Bs/$
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={onSendWhatsApp}
            disabled={isWhatsAppLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
            title="Enviar recordatorio por WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </button>
          <button
            onClick={onCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            title="Copiar enlace de pago"
          >
            {isCopied ? (
              <Check className="h-3.5 w-3.5 text-green-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {isCopied ? "Copiado" : "Copiar link"}
          </button>
        </div>
      </div>
    </div>
  );
}
