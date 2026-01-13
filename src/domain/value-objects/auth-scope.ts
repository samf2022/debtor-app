export type Role = "owner" | "admin";

export interface AuthScope {
  userId: string;
  orgId: string;
  role: Role;
}
