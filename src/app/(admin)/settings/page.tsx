"use client";

import { Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ajustes</h1>
        <p className="text-sm text-gray-500">
          Configura tu negocio
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="font-medium text-gray-900">Tasa BCV</h2>
          <p className="text-sm text-gray-500">
            Configura la tasa de cambio USD/Bs vigente
          </p>
        </div>
        <div className="px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2">
              <span className="text-sm text-gray-500">1 USD =</span>
              <span className="text-lg font-bold text-gray-900">0.00</span>
              <span className="text-sm text-gray-500">Bs</span>
            </div>
            <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              Actualizar tasa
            </button>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            <Settings className="mr-1 inline h-3 w-3" />
            La tasa se usa para mostrar equivalencias en la moneda local.
          </p>
        </div>
      </div>
    </div>
  );
}
