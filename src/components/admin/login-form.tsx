"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { LibraryLogo } from "@/components/library-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthView = "login" | "signup" | "forgot" | "change" | "recovery" | "delete";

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
  const [view, setView] = useState<AuthView>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseMode) return;
    const supabase = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setView("recovery");
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [isSupabaseMode]);

  function switchView(nextView: AuthView) {
    setView(nextView);
    setConfirmDelete(false);
    setError(null);
    setNotice(null);
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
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

  async function handleSignUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const json = (await res.json()) as {
        error?: string;
        requiresEmailConfirmation?: boolean;
        message?: string;
      };
      if (!res.ok) {
        setError(json.error || "Sign up failed.");
        return;
      }

      if (json.requiresEmailConfirmation) {
        setPassword("");
        setConfirmPassword("");
        setView("login");
        setNotice(
          json.message ||
            "Account created! Check your email to confirm your address, then sign in."
        );
        return;
      }

      router.push(nextPath || "/admin");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseMode) {
      setError(
        "Password reset emails require Supabase Auth. In Local Preview Mode, update ADMIN_DEMO_PASSWORD in your environment variables."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/admin/login?mode=recovery`,
        }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setNotice(
        "Password reset link sent! Check your email inbox and open the link to set a new password."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset link.");
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseMode) {
      setError(
        "Changing password here requires Supabase Auth. In Local Preview Mode, update ADMIN_DEMO_PASSWORD in .env.local or Vercel."
      );
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: currentPassword,
      });
      if (signInError) {
        setError("Current email or password is incorrect.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }

      await supabase.auth.signOut();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setView("login");
      setNotice("Password updated successfully! Please sign in with your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRecoverySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setView("login");
      setNotice("Your password has been reset. You can now sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteAccountSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseMode) {
      setError(
        "Deleting an account is only available in Supabase Auth mode."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error || "Unable to delete account.");
        return;
      }
      setEmail("");
      setPassword("");
      setConfirmDelete(false);
      setView("login");
      setNotice(
        json.message || "Your account and its library data have been deleted."
      );
    } catch {
      setError("Network error while deleting account.");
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f6] px-4 py-12">
      <div className="mb-8 flex flex-col items-center gap-4">
        <LibraryLogo subtitle="Admin Management Portal" />
      </div>

      <Card className="w-full max-w-md shadow-xl shadow-slate-900/5">
        <CardHeader className="space-y-2 border-b border-slate-100 pb-5">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin-Only Access
          </div>
          <CardTitle className="font-serif text-2xl text-slate-900">
            {view === "login" && "Sign in to Seat Dashboard"}
            {view === "signup" && "Create Admin Account"}
            {view === "forgot" && "Reset Admin Password"}
            {view === "change" && "Change Admin Password"}
            {view === "recovery" && "Set New Password"}
            {view === "delete" && "Delete Admin Account"}
          </CardTitle>
          <CardDescription>
            {view === "login" &&
              "Manage seats, memberships, reservations, and homepage content."}
            {view === "signup" &&
              "Register a new administrator account for Madhuram Library."}
            {view === "forgot" &&
              "Enter your admin email to receive a password reset link."}
            {view === "change" &&
              "Verify your current password to set a new admin password."}
            {view === "recovery" && "Enter your new password below to finish resetting."}
            {view === "delete" &&
              "Verify your email and password to permanently delete your account and its data."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          {(view === "login" || view === "signup") && (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchView("login")}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  view === "login"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchView("signup")}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  view === "signup"
                    ? "bg-white text-teal-800 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Create Account (Sign Up)
              </button>
            </div>
          )}
          {!isSupabaseMode && view === "login" && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold">
                  <KeyRound className="h-3.5 w-3.5" />
                  Local Preview Mode Active
                </span>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="cursor-pointer rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600"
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

          {notice && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {view === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Admin Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@madhuramlibrary.in"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => switchView("forgot")}
                    className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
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

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => switchView("change")}
                >
                  <RefreshCw className="h-4 w-4 text-teal-700" />
                  Change Password
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                  onClick={() => switchView("delete")}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Account
                </Button>
              </div>
            </form>
          )}

          {view === "signup" && (
            <form onSubmit={handleSignUpSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full Name</Label>
                <Input
                  id="signup-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tirth Patel"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Admin Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-confirm">Confirm Password</Label>
                <Input
                  id="signup-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <UserPlus className="h-4 w-4" />
                {loading ? "Creating Account..." : "Create Admin Account"}
              </Button>
            </form>
          )}

          {view === "forgot" && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">Admin Email</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@madhuramlibrary.in"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <Mail className="h-4 w-4" />
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => switchView("login")}
              >
                Back to Sign In
              </Button>
            </form>
          )}

          {view === "change" && (
            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="change-email">Admin Email</Label>
                <Input
                  id="change-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@madhuramlibrary.in"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <RefreshCw className="h-4 w-4" />
                {loading ? "Updating..." : "Update Password"}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => switchView("login")}
              >
                Back to Sign In
              </Button>
            </form>
          )}

          {view === "recovery" && (
            <form onSubmit={handleRecoverySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rec-new-password">New Password</Label>
                <Input
                  id="rec-new-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-confirm-password">Confirm New Password</Label>
                <Input
                  id="rec-confirm-password"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                <Lock className="h-4 w-4" />
                {loading ? "Saving..." : "Save New Password"}
              </Button>
            </form>
          )}

          {view === "delete" && (
            <form onSubmit={handleDeleteAccountSubmit} className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs leading-relaxed text-rose-900">
                Warning: This permanently deletes your login email and all seats,
                members, payments, and homepage settings associated with it.
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="delete-email">Account Email</Label>
                <Input
                  id="delete-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="delete-password">Password</Label>
                <Input
                  id="delete-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.checked)}
                  className="h-4 w-4 accent-rose-600"
                />
                I understand this action cannot be undone
              </label>

              <Button
                type="submit"
                variant="destructive"
                className="w-full"
                size="lg"
                disabled={loading || !confirmDelete}
              >
                <Trash2 className="h-4 w-4" />
                {loading ? "Deleting..." : "Permanently Delete Account"}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => switchView("login")}
              >
                Back to Sign In
              </Button>
            </form>
          )}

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
