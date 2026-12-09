"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex min-h-screen items-center justify-center bg-[#111111] px-4 text-white">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#18181B] p-7 shadow-2xl">
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="font-brand text-xl leading-none font-extrabold tracking-[-0.02em] uppercase">
              <span className="text-[#E11D2E]">DREE</span>
              <span className="text-white">VV</span>
            </p>
            <p className="mt-1.5 font-sans text-xs text-neutral-400">
              Admin &amp; POS Terminal Sign In
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E11D2E]/15 text-[#E11D2E]">
            <Lock className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-400 uppercase">
              Email
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@dreevv.com"
              className="h-11 w-full rounded-2xl border border-white/15 bg-black/40 px-4 font-sans text-sm text-white placeholder:text-neutral-500 focus:border-[#E11D2E] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.14em] text-neutral-400 uppercase">
              Password
            </span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-2xl border border-white/15 bg-black/40 px-4 font-sans text-sm text-white placeholder:text-neutral-500 focus:border-[#E11D2E] focus:outline-none"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="border border-[#E11D2E]/40 bg-[#E11D2E]/10 px-3 py-2 font-sans text-xs text-[#FF6B78]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-full bg-[#E11D2E] font-sans text-xs font-bold text-white transition-colors hover:bg-[#C81626] disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
