import { cn } from "@/lib/utils";
import { DebtStatus } from "@/domain/value-objects/currency";
import { debtStatusLabels } from "@/application/dtos/debt.dto";

interface StatusBadgeProps {
  status: DebtStatus;
  className?: string;
}

const statusColors: Record<DebtStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  partial: "bg-blue-100 text-blue-800",
  paid: "bg-green-100 text-green-800",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        statusColors[status],
        className
      )}
    >
      {debtStatusLabels[status]}
    </span>
  );
}
