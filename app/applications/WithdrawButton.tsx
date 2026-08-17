"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function withdraw() {
    setLoading(true);
    await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "withdrawn" }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      onClick={withdraw}
      disabled={loading}
      className="text-xs text-neutral-500 underline disabled:opacity-50"
    >
      Withdraw
    </button>
  );
}
