import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { MembersManager } from "@/components/admin/members-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getLibraryRepository } from "@/lib/data/repository";

async function MembersLoader() {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const repo = getLibraryRepository();
  const members = await repo.getMembers();

  return (
    <AdminShell admin={admin}>
      <MembersManager initialMembers={members} />
    </AdminShell>
  );
}

export default function AdminMembersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading members directory...
        </div>
      }
    >
      <MembersLoader />
    </Suspense>
  );
}
