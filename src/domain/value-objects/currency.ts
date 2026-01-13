export type Currency = "usd" | "bs";

export type DebtStatus = "pending" | "partial" | "paid";

export interface Money {
  amountUsd: number;
  amountBs: number;
  exchangeRate: number;
}
