import { QueryProvider } from "@/providers/query-provider";

export default function PayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <QueryProvider>{children}</QueryProvider>;
}
