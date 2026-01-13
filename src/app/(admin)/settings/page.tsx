"use client";

import { useState, useEffect } from "react";
import { Settings, Save, RefreshCw, Info } from "lucide-react";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { useToast } from "@/components/ui/toast";
import { PageLoading } from "@/components/ui/loading";
import { ErrorState } from "@/components/ui/error-state";

export default function SettingsPage() {
  const { showToast } = useToast();
  const { data: settings, isLoading, isError, refetch } = useSettings();
  const updateSettings = useUpdateSettings();

  const [bcvRate, setBcvRate] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (settings) {
      setBcvRate(settings.bcvRate.toString());
    }
  }, [settings]);

  useEffect(() => {
    if (settings) {
      const currentRate = parseFloat(bcvRate);
      setHasChanges(!isNaN(currentRate) && currentRate !== settings.bcvRate);
    }
  }, [bcvRate, settings]);

  const handleSave = async () => {
    const rate = parseFloat(bcvRate);

    if (isNaN(rate) || rate <= 0) {
      showToast("La tasa debe ser un número mayor a 0", "error");
      return;
    }

    try {
      await updateSettings.mutateAsync({ bcvRate: rate });
      showToast("Tasa BCV actualizada correctamente", "success");
      setHasChanges(false);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Error al actualizar tasa",
        "error"
      );
    }
  };

  const handleInputChange = (value: string) => {
    // Allow empty, numbers, and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setBcvRate(value);
    }
  };

  if (isLoading) {
    return <PageLoading message="Cargando configuración..." />;
  }

  if (isError) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const lastUpdated = settings?.updatedAt
    ? new Date(settings.updatedAt).toLocaleDateString("es-VE", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ajustes</h1>
        <p className="text-sm text-gray-500">Configura tu negocio</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="font-medium text-gray-900">Tasa BCV</h2>
          <p className="text-sm text-gray-500">
            Configura la tasa de cambio USD/Bs vigente
          </p>
        </div>

        <div className="space-y-4 px-6 py-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="bcv-rate"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Tasa de cambio
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">1 USD =</span>
                <input
                  id="bcv-rate"
                  type="text"
                  inputMode="decimal"
                  value={bcvRate}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="0.00"
                  className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-lg font-semibold focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-500">Bs</span>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={!hasChanges || updateSettings.isPending}
              className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updateSettings.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Guardar
                </>
              )}
            </button>
          </div>

          <div className="rounded-lg bg-blue-50 p-3">
            <div className="flex gap-2">
              <Info className="h-4 w-4 shrink-0 text-blue-600" />
              <div className="text-sm text-blue-700">
                <p className="font-medium">¿Cómo se usa la tasa?</p>
                <p className="mt-1">
                  La tasa BCV se usa para mostrar el equivalente en bolívares de
                  todas las deudas y pagos en dólares. Actualiza este valor
                  diariamente para mantener las conversiones precisas.
                </p>
              </div>
            </div>
          </div>

          {lastUpdated && (
            <p className="flex items-center gap-1 text-xs text-gray-500">
              <Settings className="h-3 w-3" />
              Última actualización: {lastUpdated}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
