"use client";

// The one place a couple pays, and where they land on the way back (#premium).
import { useEffect, useState } from "react";
import type { PaymentOptions } from "../../../../lib/payments/config";
import { PRICE_RS } from "../../../../lib/payments/price";
import { smallButton } from "./autosave";
import { startEsewaDemo, startEsewaPayment, startKhaltiPayment } from "./payment-actions";

export type PaymentProps = PaymentOptions & { result?: string; reference?: string };

const MESSAGES: Record<string, string> = {
  pending: "Your payment isn't confirmed yet. If you paid, check again in a moment; if you didn't, nothing was charged.",
  cancelled: "Payment cancelled. Nothing was charged.",
  failed: "Payment failed. Your wedding is not unlocked.",
  demo: "That was a test payment. Nothing was charged and your wedding is not unlocked. Real payments are coming soon.",
  "demo-cancelled": "Test payment cancelled. Nothing was charged.",
};

// eSewa takes a form post from the browser. The server built and signed every field.
function submitForm(url: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
}

export function PremiumUnlock({ weddingId, isPaid, payment }: { weddingId: string; isPaid: boolean; payment: PaymentProps }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [openRef, setOpenRef] = useState("");

  // Back from the provider's page, the browser may restore this one as it was left.
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function pay(provider: "esewa" | "khalti" | "demo") {
    setBusy(true);
    setError("");
    setOpenRef("");
    try {
      if (provider === "demo") {
        const res = await startEsewaDemo(weddingId);
        if (res.ok) return submitForm(res.url, res.fields);
        setError(res.error);
      } else if (provider === "esewa") {
        const res = await startEsewaPayment(weddingId);
        if (res.ok) return submitForm(res.url, res.fields);
        setError(res.error);
        setOpenRef(res.checkRef ?? "");
      } else {
        const res = await startKhaltiPayment(weddingId);
        if (res.ok) return window.location.assign(res.url);
        setError(res.error);
        setOpenRef(res.checkRef ?? "");
      }
    } catch {
      setError("Couldn't start the payment. Check your connection, then try again.");
    }
    setBusy(false);
  }

  // A full page load on purpose: the route asks the provider and redirects back here.
  const checkLink = (ref: string, label: string) => (
    <a className="underline underline-offset-4" href={`/api/payments/check/${encodeURIComponent(ref)}`}>
      {label}
    </a>
  );

  // "ok" in the address bar is only believed when the database agrees.
  if (isPaid) {
    return payment.result === "ok" ? (
      <p id="premium" role="status" className="scroll-mt-4 rounded-md border-2 border-pati p-3 font-semibold text-pati">
        Payment successful. Premium designs and the 10-photo gallery are unlocked.
      </p>
    ) : null;
  }
  const message = payment.result ? MESSAGES[payment.result] : undefined;
  if (!payment.esewa && !payment.khalti && !payment.demo && !message) return null;

  return (
    <div id="premium" className="scroll-mt-4 space-y-3 rounded-md border-2 border-sindoor p-4">
      {message && (
        <p role="status" className="font-semibold text-sindoor">
          {message}{" "}
          {payment.result === "pending" && payment.reference && checkLink(payment.reference, "Check again")}
        </p>
      )}
      <div>
        <p className="font-semibold">Unlock premium — Rs {PRICE_RS}</p>
        <p className="text-caption">One payment for this wedding: every premium design and a gallery of up to 10 photos.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {payment.demo && (
          <button type="button" className={smallButton} disabled={busy} onClick={() => pay("demo")}>
            Try eSewa (test)
          </button>
        )}
        {payment.esewa && (
          <button type="button" className={smallButton} disabled={busy} onClick={() => pay("esewa")}>
            Pay with eSewa
          </button>
        )}
        {payment.khalti && (
          <button type="button" className={smallButton} disabled={busy} onClick={() => pay("khalti")}>
            Pay with Khalti
          </button>
        )}
      </div>
      {payment.test && <p className="text-caption">Test mode: no real money moves.</p>}
      {payment.demo && (
        <p className="text-caption">
          Payments are in test mode. You&apos;ll pay with eSewa&apos;s test account (ID 9711111111, password Test@123, MPIN
          1122, token 123456). No money is taken and premium stays locked. Real payments are coming soon.
        </p>
      )}
      <p aria-live="polite" className="min-h-6 text-caption font-semibold text-sindoor">
        {busy ? <span className="text-masi">Opening the payment page…</span> : error}
        {!busy && openRef && <> {checkLink(openRef, "check it")}</>}
      </p>
    </div>
  );
}
