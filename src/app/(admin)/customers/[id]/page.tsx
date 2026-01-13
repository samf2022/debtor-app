"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, User } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CustomerDetailPage({ params }: PageProps) {
  const { id } = use(params);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/customers"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Detalle del Cliente</h1>
          <p className="text-sm text-gray-500">ID: {id}</p>
        </div>
      </div>

      <EmptyState
        icon={<User className="h-6 w-6 text-gray-400" />}
        title="Detalle en construcción"
        description="El detalle del cliente y sus deudas se implementará en PR 6."
      />
    </div>
  );
}
