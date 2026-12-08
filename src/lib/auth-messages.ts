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
export const SIGN_IN_OFF = "Sign-in isn't set up yet.";
export const BAD_LOGIN = "That email and password don't match. Check them and try again.";
export const EMAIL_TAKEN = "That email already has an account. Try signing in instead.";
export const WEAK_PASSWORD = "Use a password of at least 8 characters.";
export const CONFIRM_EMAIL_ON =
  "Almost there. Check your email to confirm your address, then sign in. If you already have an account, sign in instead.";
export const NOT_CONFIRMED = "Confirm your email first. Check your inbox for the confirmation message.";
export const MIN_PASSWORD = 8;

// Errors from signInWithPassword and signUp. Map on code; the raw text never reaches the page.
export function authErrorMessage(error: AuthError): string {
  if (error?.status === 429 || error?.code?.includes("rate_limit")) return RATE_LIMITED;
  switch (error?.code) {
    case "invalid_credentials":
      return BAD_LOGIN;
    case "email_not_confirmed":
      return NOT_CONFIRMED;
    case "user_already_exists":
    case "email_exists":
      return EMAIL_TAKEN;
    case "weak_password":
      return WEAK_PASSWORD;
    case "email_provider_disabled":
    case "signup_disabled":
      return SIGN_IN_OFF;
    case "email_address_invalid":
    case "validation_failed":
      return BAD_EMAIL;
    default:
      return SOMETHING_WRONG;
  }
}

// Shape check only; Supabase does the real one.
export function looksLikeEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
