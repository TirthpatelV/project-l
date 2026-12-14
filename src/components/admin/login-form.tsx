"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { LibraryLogo } from "@/components/library-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLoginForm({
  isSupabaseMode,
  demoEmail,
  demoPassword,
  nextPath,
}: {
  isSupabaseMode: boolean;
  demoEmail: string;
  demoPassword: string;
  nextPath: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Sign in failed.");
        return;
      }
      router.push(nextPath || "/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf9f6] px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-4">
        <LibraryLogo subtitle="Admin Management Portal" />
      </div>

      <Card className="w-full max-w-md shadow-xl shadow-slate-900/5">
        <CardHeader className="space-y-2 border-b border-slate-100 pb-5">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin-Only Access
          </div>
          <CardTitle className="font-serif text-2xl text-slate-900">
            Sign in to Seat Dashboard
          </CardTitle>
          <CardDescription>
            Manage seats, memberships, reservations, and monthly fee payments.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 space-y-5">
          {!isSupabaseMode && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  Local Preview Mode Active
                </span>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 cursor-pointer"
                >
                  Use Demo Credentials
                </button>
              </div>
              <p className="text-amber-800">
                Email: <code className="font-mono font-semibold">{demoEmail}</code>
                <br />
                Password: <code className="font-mono font-semibold">{demoPassword}</code>
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Admin Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@luminarylibrary.in"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              <Lock className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign In to Admin Portal"}
            </Button>
          </form>

          <div className="pt-2 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Public Reading Library Site
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
