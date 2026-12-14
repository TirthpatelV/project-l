import { NextRequest, NextResponse } from "next/server";
import {
  createLocalSessionToken,
  DEMO_ADMIN_CREDENTIALS,
  LOCAL_SESSION_COOKIE,
} from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      if (
        email !== DEMO_ADMIN_CREDENTIALS.email.toLowerCase() ||
        password !== DEMO_ADMIN_CREDENTIALS.password
      ) {
        return NextResponse.json(
          { error: "Invalid admin email or password." },
          { status: 401 }
        );
      }

      const token = createLocalSessionToken(
        DEMO_ADMIN_CREDENTIALS.email,
        "Library Administrator"
      );
      const response = NextResponse.json({
        user: {
          id: "local-admin-1",
          email: DEMO_ADMIN_CREDENTIALS.email,
          fullName: "Library Administrator",
          mode: "local",
        },
      });
      response.cookies.set(LOCAL_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        secure: process.env.NODE_ENV === "production",
      });
      return response;
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid credentials." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("id, email, full_name, role")
      .eq("id", data.user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Access denied. This account does not have admin privileges." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        mode: "supabase",
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to process login." },
      { status: 500 }
    );
  }
}
