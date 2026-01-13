"use client";

import { Users, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export default function CustomersPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500">
            Gestiona tus clientes y sus deudas
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" />
          Nuevo cliente
        </button>
      </div>

      <EmptyState
        icon={<Users className="h-6 w-6 text-gray-400" />}
        title="No hay clientes"
        description="Comienza agregando tu primer cliente."
        action={
          <button className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            Agregar cliente
          </button>
        }
      />
    </div>
  );
}
