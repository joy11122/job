"use client";

import { useState } from "react";

interface Props {
  verified: boolean;
  initialPhone: string | null;
  onVerified: (phone: string) => void;
}

export default function EmployerPhoneVerification({ verified, initialPhone, onVerified }: Props) {
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [step, setStep] = useState<"idle" | "code-sent">("idle");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function sendCode() {
    setError(null);
    setInfo(null);
    setSending(true);
    try {
      const res = await fetch("/api/employer/verify-phone/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Couldn't send the code. Try again.");
        return;
      }
      setStep("code-sent");
      setInfo("Code sent — check your phone.");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function confirmCode() {
    setError(null);
    setConfirming(true);
    try {
      const res = await fetch("/api/employer/verify-phone/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Couldn't verify that code.");
        return;
      }
      onVerified(phone);
      setStep("idle");
      setCode("");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setConfirming(false);
    }
  }

  if (verified) {
    return (
      <div
        className="flex items-center gap-2 rounded-xl border px-4 py-3 text-sm"
        style={{ borderColor: "var(--line)", background: "#F0F6F2" }}
      >
        <span
          className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs shrink-0"
          style={{ background: "var(--signal)" }}
        >
          ✓
        </span>
        <span>
          Verified business phone{initialPhone ? ` — ${initialPhone}` : ""}. Your listings show a
          verified badge.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border p-4" style={{ borderColor: "var(--line)" }}>
      <p className="text-sm font-medium mb-1">Verify your business phone</p>
      <p className="text-sm text-neutral-600 mb-3">
        Confirm a phone number by SMS to earn a verified badge on your job listings.
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="tel"
          placeholder="01XXXXXXXXX"
          className="input flex-1"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={step === "code-sent"}
        />
        {step === "idle" ? (
          <button
            onClick={sendCode}
            disabled={sending || !phone}
            className="px-4 py-2.5 rounded-xl text-white text-sm font-medium disabled:opacity-60 shrink-0"
            style={{ background: "var(--signal)" }}
          >
            {sending ? "Sending…" : "Send code"}
          </button>
        ) : (
          <button
            onClick={() => {
              setStep("idle");
              setCode("");
              setError(null);
              setInfo(null);
            }}
            className="px-4 py-2.5 rounded-xl border text-sm font-medium shrink-0"
            style={{ borderColor: "var(--line)" }}
          >
            Change number
          </button>
        )}
      </div>

      {step === "code-sent" && (
        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit code"
            className="input flex-1"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <button
            onClick={confirmCode}
            disabled={confirming || code.length !== 6}
            className="px-4 py-2.5 rounded-xl text-white text-sm font-medium disabled:opacity-60 shrink-0"
            style={{ background: "var(--signal)" }}
          >
            {confirming ? "Verifying…" : "Confirm"}
          </button>
        </div>
      )}

      {info && !error && <p className="text-sm mt-2" style={{ color: "var(--signal)" }}>{info}</p>}
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
