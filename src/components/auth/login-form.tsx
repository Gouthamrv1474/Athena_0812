"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/forecast/section";

/** Post-login target: same-origin paths only. Parsing as a URL also rejects tricks like "/\evil.com" and "//evil.com". */
function safeNextPath(next: string | null): string {
  if (!next) return "/";
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<null | "credentials" | "service">(null);
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        // A #section in the link survives the redirect to /login in the browser; keep it on the way back.
        const target = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        router.replace(target.includes("#") ? target : `${target}${window.location.hash}`);
        router.refresh();
        return;
      }
      // 401 means the details were wrong; anything else means the service could not be reached or failed.
      setError(res.status === 401 ? "credentials" : "service");
    } catch {
      setError("service");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <label className="block space-y-1.5 text-sm font-medium text-navy-800">
        Email
        <input className={inputClass} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block space-y-1.5 text-sm font-medium text-navy-800">
        Password
        <input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error === "credentials" && <p role="alert" className="text-xs font-medium text-red-700">The email or password is not right. Check both and try again.</p>}
      {error === "service" && <p role="alert" className="text-xs font-medium text-red-700">We could not sign you in because the service did not respond. Check your connection and try again.</p>}
      <Button type="submit" className="h-9 w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
