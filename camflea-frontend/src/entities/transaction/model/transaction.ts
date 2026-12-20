import type { Tables } from "@/shared/api/supabase/types";

export type Transaction = Tables<"marketplace_transactions"> & { reviewed?: boolean };

export type TransactionStatus =
  | "cart"
  | "requested"
  | "sent"
  | "received"
  | "completed"
  | "cancelled";

export type TransactionAction = "request" | "accept" | "received" | "complete" | "cancel";
export type TransactionActor = "buyer" | "seller";
