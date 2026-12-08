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
    <div className="fixed inset-0 z-50 flex min-h-screen items-center justify-center bg-[#0A0A0A] px-4 text-white">
      <div className="w-full max-w-sm border border-white/15 bg-[#111111] p-7 shadow-2xl">
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#E11D2E] uppercase">
              DREEVV STUDIO
            </p>
            <h1 className="mt-1 font-display text-3xl leading-none font-black uppercase">
              ADMIN ACCESS
            </h1>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
            <Lock className="h-4 w-4" strokeWidth={2} />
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
              className="h-11 w-full border border-white/15 bg-black/50 px-3 font-sans text-sm text-white placeholder:text-neutral-600 focus:border-[#E11D2E] focus:outline-none"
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
              className="h-11 w-full border border-white/15 bg-black/50 px-3 font-sans text-sm text-white placeholder:text-neutral-600 focus:border-[#E11D2E] focus:outline-none"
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
            className="h-11 w-full bg-[#E11D2E] font-mono text-xs font-bold tracking-[0.16em] text-white uppercase transition-colors hover:bg-white hover:text-[#0A0A0A] disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
