import { NextRequest, NextResponse } from "next/server";
import { LOCAL_SESSION_COOKIE } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
    };

    if (!isSupabaseConfigured()) {
      const response = NextResponse.json({
        deleted: true,
        message: "Local session cleared.",
      });
      response.cookies.delete(LOCAL_SESSION_COOKIE);
      return response;
    }

    const supabase = await createSupabaseServerClient();

    if (body.email && body.password) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: body.email.trim().toLowerCase(),
        password: body.password,
      });
      if (signInError) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }
    }

    const { error: rpcError } = await supabase.rpc("delete_own_account");
    if (rpcError) {
      return NextResponse.json(
        { error: rpcError.message || "Unable to delete account." },
        { status: 400 }
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({
      deleted: true,
      message: "Account and all associated library data permanently deleted.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete account." },
      { status: 500 }
    );
  }
}
