import { NextRequest, NextResponse } from "next/server";
import { createLocalSessionToken, LOCAL_SESSION_COOKIE } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
    };
    const fullName = (body.fullName || "").trim() || "Library Admin";
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const token = createLocalSessionToken(email, fullName);
      const response = NextResponse.json({
        requiresEmailConfirmation: false,
        user: {
          id: "local-admin-1",
          email,
          fullName,
          mode: "local",
        },
      });
      response.cookies.set(LOCAL_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Unable to create admin account." },
        { status: 400 }
      );
    }

    if (data.session) {
      await supabase
        .from("admin_profiles")
        .upsert(
          {
            id: data.user.id,
            email: data.user.email || email,
            full_name: fullName,
            role: "admin",
          },
          { onConflict: "id" }
        );

      return NextResponse.json({
        requiresEmailConfirmation: false,
        user: {
          id: data.user.id,
          email: data.user.email || email,
          fullName,
          mode: "supabase",
        },
      });
    }

    return NextResponse.json({
      requiresEmailConfirmation: true,
      message:
        "Account created! Check your email to confirm your address, then sign in.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process sign up request." },
      { status: 500 }
    );
  }
}
