import { cn } from "@/lib/utils";
import { PaymentStatus } from "@/domain/value-objects/payment-status";
import { paymentStatusLabels } from "@/application/dtos/payment.dto";

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

const statusColors: Record<PaymentStatus, string> = {
  pending_verification: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        statusColors[status],
        className
      )}
    >
      {paymentStatusLabels[status]}
    </span>
  );
}
