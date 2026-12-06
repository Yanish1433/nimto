// Supabase errors in plain words. The raw error text never reaches the page.

type DbError = { code?: string | null } | null | undefined;
type AuthError = { status?: number | null; code?: string | null } | null | undefined;

export const SLUG_RULE =
  "Use 3 to 40 lowercase letters, numbers and single hyphens, starting and ending with a letter or number (like ram-sita).";
export const SLUG_TAKEN = "That address is taken";
export const SLUG_RESERVED = "That address is reserved. Try another.";
export const SOMETHING_WRONG = "Something went wrong, try again";

// Errors from the create_wedding RPC. The subdomain format is checked before the call,
// so a check violation (23514) after it means a reserved word such as "admin".
export function claimErrorMessage(error: DbError): string {
  switch (error?.code) {
    case "23505":
      return SLUG_TAKEN;
    case "23514":
      return SLUG_RESERVED;
    default:
      return SOMETHING_WRONG;
  }
}

export const RATE_LIMITED = "Please wait a minute and try again";
export const BAD_EMAIL = "Check the email address and try again";
export const SEND_FAILED = "We couldn't send the link. Try again.";
export const SIGN_IN_OFF = "Sign-in isn't set up yet.";

// Errors from signInWithOtp.
export function sendLinkErrorMessage(error: AuthError): string {
  if (error?.status === 429 || error?.code?.includes("rate_limit")) return RATE_LIMITED;
  if (error?.code === "email_address_invalid" || error?.code === "validation_failed") return BAD_EMAIL;
  return SEND_FAILED;
}

// Shape check only; Supabase does the real one.
export function looksLikeEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
