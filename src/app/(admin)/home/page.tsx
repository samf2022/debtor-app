"use client";

import { Home } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">
          Resumen de tu negocio
        </p>
      </div>

      <EmptyState
        icon={<Home className="h-6 w-6 text-gray-400" />}
        title="Dashboard en construcción"
        description="Pronto podrás ver los KPIs de tu negocio aquí."
      />
    </div>
  );
}
