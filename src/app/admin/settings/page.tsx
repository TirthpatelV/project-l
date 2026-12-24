import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { SiteContentEditor } from "@/components/admin/site-content-editor";
import { getCurrentAdmin } from "@/lib/auth";
import { getLibraryRepository } from "@/lib/data/repository";

async function SettingsLoader() {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const repo = getLibraryRepository();
  const [siteContent, plans] = await Promise.all([
    repo.getSiteContent(),
    repo.getPlans(),
  ]);

  const publicSiteUrl = admin.mode === "supabase" ? `/?library=${admin.id}` : "/";

  return (
    <AdminShell admin={admin}>
      <SiteContentEditor
        initialContent={siteContent}
        initialPlans={plans}
        adminEmail={admin.email}
        publicSiteUrl={publicSiteUrl}
      />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading site content editor...
        </div>
      }
    >
      <SettingsLoader />
    </Suspense>
  );
}
