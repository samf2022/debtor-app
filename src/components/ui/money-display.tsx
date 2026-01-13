import { cn } from "@/lib/utils";

interface MoneyDisplayProps {
  amountUsd: number;
  amountBs: number;
  bcvRate?: number;
  showRate?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatBs(amount: number): string {
  return `Bs ${new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function MoneyDisplay({
  amountUsd,
  amountBs,
  bcvRate,
  showRate = false,
  size = "md",
  className,
}: MoneyDisplayProps) {
  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <div className={cn("space-y-0.5", className)}>
      <div className={cn("font-semibold text-gray-900", sizeClasses[size])}>
        {formatUsd(amountUsd)}
      </div>
      <div className={cn("text-gray-500", size === "lg" ? "text-base" : "text-sm")}>
        {formatBs(amountBs)}
      </div>
      {showRate && bcvRate && (
        <div className="text-xs text-gray-400">
          Tasa BCV: {bcvRate.toFixed(2)}
        </div>
      )}
    </div>
  );
}

interface MoneyDisplayInlineProps {
  amountUsd: number;
  amountBs: number;
  className?: string;
}

export function MoneyDisplayInline({
  amountUsd,
  amountBs,
  className,
}: MoneyDisplayInlineProps) {
  return (
    <span className={cn("text-sm", className)}>
      <span className="font-medium text-gray-900">{formatUsd(amountUsd)}</span>
      <span className="mx-1 text-gray-400">|</span>
      <span className="text-gray-500">{formatBs(amountBs)}</span>
    </span>
  );
}
