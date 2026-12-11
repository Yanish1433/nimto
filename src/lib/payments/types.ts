export type Provider = "esewa" | "khalti";

// A row of public.payments, as get_payment() returns it. amount is in paisa.
export type PaymentRow = {
  ref: string;
  provider: Provider;
  provider_ref: string | null;
  amount: number;
  status: "pending" | "paid" | "failed";
  live: boolean; // the mode it was started in
  subdomain: string | null;
};

// What the provider says now. Only "paid" unlocks anything; "pending" may be checked again.
export type Verdict = { state: "paid" | "pending" | "cancelled" | "failed"; raw: Record<string, unknown> | null };

export const PROVIDER_TIMEOUT_MS = 10_000;
