// One payment unlocks one wedding. The database sets the amount itself (start_payment in
// supabase/migrations/0014_payments.sql); price.test.ts keeps the two in step.
export const PRICE_RS = 1499;
export const PRICE_PAISA = PRICE_RS * 100;
