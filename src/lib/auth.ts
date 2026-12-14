import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";

export const LOCAL_SESSION_COOKIE = "lumina_admin_session";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  mode: "supabase" | "local";
}

export const DEMO_ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_DEMO_EMAIL || "admin@luminarylibrary.in",
  password: process.env.ADMIN_DEMO_PASSWORD || "Admin@1234",
};

function getSessionSecret(): string {
  return process.env.LOCAL_SESSION_SECRET || "luminary-reading-library-dev-secret-2026";
}

export function createLocalSessionToken(email: string, fullName: string): string {
  const payload = JSON.stringify({
    id: "local-admin-1",
    email,
    fullName,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyLocalSessionToken(token: string | undefined): AdminUser | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expectedSignature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      id: string;
      email: string;
      fullName: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      id: parsed.id,
      email: parsed.email,
      fullName: parsed.fullName,
      mode: "local",
    };
  } catch {
    return null;
  }
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
    return verifyLocalSessionToken(token);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("id, email, full_name, role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "admin") return null;

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      mode: "supabase",
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return admin;
}
