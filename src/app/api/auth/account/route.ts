import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Account editing requires Supabase Auth. In Local Preview Mode, update ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD.",
        },
        { status: 400 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    const nextEmail = body.email?.trim().toLowerCase();
    const nextPassword = body.password || "";

    if (!nextEmail && !nextPassword) {
      return NextResponse.json(
        { error: "Provide a new email or password." },
        { status: 400 }
      );
    }

    if (nextPassword && nextPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const updatePayload: { email?: string; password?: string } = {};
    if (nextEmail && nextEmail !== admin.email.toLowerCase()) {
      updatePayload.email = nextEmail;
    }
    if (nextPassword) {
      updatePayload.password = nextPassword;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({
        message: "No changes to update.",
        email: admin.email,
      });
    }

    const { data, error } = await supabase.auth.updateUser(updatePayload);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (updatePayload.email) {
      await supabase
        .from("admin_profiles")
        .update({ email: updatePayload.email })
        .eq("id", admin.id);
    }

    return NextResponse.json({
      email: data.user?.email || updatePayload.email || admin.email,
      message: updatePayload.email
        ? "Account updated! If email confirmation is enabled, check your new email inbox to confirm."
        : "Password updated successfully!",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update account." },
      { status: 500 }
    );
  }
}
