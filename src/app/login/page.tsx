
"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import {
  ShieldCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRegistered(params.get("registered") === "true");
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    await signIn("google", { callbackUrl: "/" });
  }

  return (
    <main className="min-h-screen bg-[#080b16] text-white flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 mb-8"
        >
          <div className="h-11 w-11 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
            <ShieldCheck className="text-cyan-400" size={25} />
          </div>

          <span className="text-2xl font-bold tracking-tight">
            OfferShield <span className="text-cyan-400">AI</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-[#101626] p-7 shadow-2xl shadow-black/30">

          <div className="text-center mb-7">
            <p className="text-xs font-semibold tracking-[0.2em] text-cyan-400 mb-3">
              SECURE ACCESS
            </p>

            <h1 className="text-3xl font-bold">
              Welcome back
            </h1>

            <p className="text-sm text-slate-400 mt-2">
              Sign in to continue protecting your career.
            </p>
          </div>

          {registered && (
            <div className="mb-5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              Account created successfully. Please sign in.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">

            <div>
              <label className="block text-sm text-slate-300 mb-2">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="w-full rounded-xl border border-white/10 bg-[#090f1d] pl-11 pr-4 py-3 text-sm outline-none transition focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-300 mb-2">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-white/10 bg-[#090f1d] px-4 py-3 pr-12 text-sm outline-none transition focus:border-cyan-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-cyan-400 py-3.5 font-semibold text-[#07111c] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>

          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-white/10" />

            <span className="text-xs text-slate-500">
              OR CONTINUE WITH
            </span>

            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full rounded-xl border border-white/10 bg-[#090f1d] py-3 text-sm font-medium hover:border-cyan-400/50 transition"
          >
            Continue with Google
          </button>

          <p className="text-center text-sm text-slate-400 mt-6">
            Don't have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Create account
            </Link>
          </p>

        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Protected access for safer career decisions.
        </p>

      </div>
    </main>
  );
}
