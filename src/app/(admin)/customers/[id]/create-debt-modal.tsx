"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateDebt } from "@/hooks/use-debts";
import { useSettings } from "@/hooks/use-settings";
import { useToast } from "@/components/ui/toast";
import { createDebtSchema } from "@/application/dtos/debt.dto";
import { Currency, currencyLabels } from "@/application/dtos/debt.dto";
import { cn } from "@/lib/utils";

interface CreateDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string;
}

interface FormErrors {
  baseCurrency?: string;
  amount?: string;
  dueDate?: string;
  description?: string;
}

export function CreateDebtModal({
  isOpen,
  onClose,
  customerId,
}: CreateDebtModalProps) {
  const { showToast } = useToast();
  const { data: settings } = useSettings();
  const createDebt = useCreateDebt();

  const [formData, setFormData] = useState({
    baseCurrency: "usd" as Currency,
    amount: "",
    dueDate: "",
    description: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const data = {
      customerId,
      baseCurrency: formData.baseCurrency,
      amount: parseFloat(formData.amount) || 0,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      description: formData.description || null,
    };

    const validation = createDebtSchema.safeParse(data);
    if (!validation.success) {
      const fieldErrors: FormErrors = {};
      validation.error.errors.forEach((err) => {
        const field = err.path[0] as keyof FormErrors;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    try {
      await createDebt.mutateAsync(validation.data);
      showToast("Deuda creada exitosamente", "success");
      handleClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Error al crear deuda",
        "error"
      );
    }
  };

  const handleClose = () => {
    setFormData({
      baseCurrency: "usd",
      amount: "",
      dueDate: "",
      description: "",
    });
    setErrors({});
    onClose();
  };

  const handleChange = (
    field: keyof typeof formData,
    value: string | Currency
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Calculate preview amounts
  const amount = parseFloat(formData.amount) || 0;
  const bcvRate = settings?.bcvRate || 0;
  const previewUsd = formData.baseCurrency === "usd" ? amount : bcvRate > 0 ? amount / bcvRate : 0;
  const previewBs = formData.baseCurrency === "bs" ? amount : amount * bcvRate;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Nueva Deuda</h2>
          <button
            onClick={handleClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!settings || bcvRate <= 0 ? (
          <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">
            Debes configurar la tasa BCV antes de crear deudas.
            <a href="/settings" className="ml-1 font-medium underline">
              Ir a Ajustes
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Currency Selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Moneda base <span className="text-red-500">*</span>
              </label>
              <div className="mt-1 flex gap-2">
                {(["usd", "bs"] as Currency[]).map((currency) => (
                  <button
                    key={currency}
                    type="button"
                    onClick={() => handleChange("baseCurrency", currency)}
                    className={cn(
                      "flex-1 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                      formData.baseCurrency === currency
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-gray-200 text-gray-700 hover:bg-gray-50"
                    )}
                  >
                    {currencyLabels[currency]}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                Monto en {currencyLabels[formData.baseCurrency]} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="amount"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => handleChange("amount", e.target.value)}
                className={cn(
                  "mt-1 block w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-1",
                  errors.amount
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                )}
                placeholder={formData.baseCurrency === "usd" ? "100.00" : "5000.00"}
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-red-500">{errors.amount}</p>
              )}
            </div>

            {/* Preview */}
            {amount > 0 && (
              <div className="rounded-lg bg-gray-50 p-3 text-sm">
                <p className="text-gray-600">Equivalencia:</p>
                <p className="font-medium text-gray-900">
                  ${previewUsd.toFixed(2)} USD = Bs {previewBs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Tasa BCV: {bcvRate.toFixed(2)} Bs/$
                </p>
              </div>
            )}

            {/* Due Date */}
            <div>
              <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700">
                Fecha de vencimiento <span className="text-gray-400">(opcional)</span>
              </label>
              <input
                type="date"
                id="dueDate"
                value={formData.dueDate}
                onChange={(e) => handleChange("dueDate", e.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Descripción <span className="text-gray-400">(opcional)</span>
              </label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                rows={2}
                className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Ej: Compra de mercancía"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={createDebt.isPending}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createDebt.isPending ? "Creando..." : "Crear deuda"}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
