import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminLoginForm } from "@/components/admin/login-form";
import { DEMO_ADMIN_CREDENTIALS, getCurrentAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await connection();
  const admin = await getCurrentAdmin();
  const params = await searchParams;
  const nextPath = params?.next && params.next.startsWith("/admin") ? params.next : "/admin";

  if (admin) {
    redirect(nextPath);
  }

  return (
    <AdminLoginForm
      isSupabaseMode={isSupabaseConfigured()}
      demoEmail={DEMO_ADMIN_CREDENTIALS.email}
      demoPassword={DEMO_ADMIN_CREDENTIALS.password}
      nextPath={nextPath}
    />
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading admin login...
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
