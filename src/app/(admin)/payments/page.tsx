"use client";

import { CreditCard } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export default function PaymentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pagos</h1>
        <p className="text-sm text-gray-500">
          Valida los pagos reportados por tus clientes
        </p>
      </div>

      <div className="flex gap-2 border-b border-gray-200 pb-4">
        <button className="rounded-full bg-blue-100 px-4 py-1.5 text-sm font-medium text-blue-700">
          Pendientes
        </button>
        <button className="rounded-full px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100">
          Confirmados
        </button>
        <button className="rounded-full px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100">
          Rechazados
        </button>
      </div>

      <EmptyState
        icon={<CreditCard className="h-6 w-6 text-gray-400" />}
        title="No hay pagos pendientes"
        description="Los pagos reportados por tus clientes aparecerán aquí para su validación."
      />
    </div>
  );
}
