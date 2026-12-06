import { describe, expect, it } from "vitest";
import {
  BAD_EMAIL,
  claimErrorMessage,
  looksLikeEmail,
  RATE_LIMITED,
  SEND_FAILED,
  sendLinkErrorMessage,
  SLUG_RESERVED,
  SLUG_TAKEN,
  SOMETHING_WRONG,
} from "./auth-messages";

describe("claimErrorMessage (create_wedding RPC)", () => {
  it("a taken subdomain (23505, also the sample slugs) is 'That address is taken'", () => {
    expect(claimErrorMessage({ code: "23505" })).toBe("That address is taken");
    expect(SLUG_TAKEN).toBe("That address is taken");
  });

  it("a reserved word (23514 check violation) says it is reserved", () => {
    expect(claimErrorMessage({ code: "23514" })).toBe(SLUG_RESERVED);
  });

  it.each([{ code: "42501" }, { code: "PGRST202" }, { code: "" }, {}, null, undefined])(
    "anything else (%j) is 'Something went wrong, try again'",
    (error) => {
      expect(claimErrorMessage(error)).toBe(SOMETHING_WRONG);
      expect(SOMETHING_WRONG).toBe("Something went wrong, try again");
    },
  );
});

describe("sendLinkErrorMessage (signInWithOtp)", () => {
  it("rate limits are 'Please wait a minute and try again'", () => {
    expect(sendLinkErrorMessage({ status: 429 })).toBe(RATE_LIMITED);
    expect(sendLinkErrorMessage({ status: 400, code: "over_email_send_rate_limit" })).toBe(RATE_LIMITED);
    expect(sendLinkErrorMessage({ code: "over_request_rate_limit" })).toBe(RATE_LIMITED);
    expect(RATE_LIMITED).toBe("Please wait a minute and try again");
  });

  it("an invalid address asks to check it", () => {
    expect(sendLinkErrorMessage({ status: 400, code: "email_address_invalid" })).toBe(BAD_EMAIL);
  });

  it("anything else is a plain message, never the raw error", () => {
    expect(sendLinkErrorMessage({ status: 500, code: "unexpected_failure" })).toBe(SEND_FAILED);
    expect(sendLinkErrorMessage(null)).toBe(SEND_FAILED);
  });
});

describe("looksLikeEmail", () => {
  it.each(["a@b.co", "maya.gurung+test@example.com.np"])("accepts %s", (e) => expect(looksLikeEmail(e)).toBe(true));
  it.each(["", "maya", "maya@", "@example.com", "maya@example", "ma ya@example.com", `${"a".repeat(250)}@b.co`])(
    "rejects %j",
    (e) => expect(looksLikeEmail(e)).toBe(false),
  );
});
