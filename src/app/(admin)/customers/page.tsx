"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users, Plus, Phone } from "lucide-react";
import { useCustomers } from "@/hooks/use-customers";
import { useDebounce } from "@/hooks/use-debounce";
import { DataTable } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/search-input";
import { CustomerDTO } from "@/application/dtos/customer.dto";

export default function CustomersPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const { data: customers, isLoading, isError, refetch } = useCustomers(debouncedSearch);

  const columns = [
    {
      key: "name",
      header: "Nombre",
      render: (customer: CustomerDTO) => (
        <span className="font-medium">{customer.name}</span>
      ),
    },
    {
      key: "phone",
      header: "Teléfono",
      render: (customer: CustomerDTO) => (
        <span className="flex items-center gap-1.5 text-gray-600">
          <Phone className="h-3.5 w-3.5" />
          {customer.phone}
        </span>
      ),
    },
    {
      key: "email",
      header: "Email",
      className: "hidden lg:table-cell",
      render: (customer: CustomerDTO) => (
        <span className="text-gray-500">{customer.email || "-"}</span>
      ),
    },
  ];

  const handleRowClick = (customer: CustomerDTO) => {
    router.push(`/customers/${customer.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500">
            Gestiona tus clientes y sus deudas
          </p>
        </div>
        <Link
          href="/customers/new"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo cliente
        </Link>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Buscar por nombre o teléfono..."
      />

      <DataTable
        columns={columns}
        data={customers || []}
        keyField="id"
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onRowClick={handleRowClick}
        emptyState={{
          icon: <Users className="h-6 w-6 text-gray-400" />,
          title: search ? "No se encontraron clientes" : "No hay clientes",
          description: search
            ? "Intenta con otro término de búsqueda"
            : "Comienza agregando tu primer cliente.",
          action: !search ? (
            <Link
              href="/customers/new"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Agregar cliente
            </Link>
          ) : undefined,
        }}
      />
    </div>
  );
}
