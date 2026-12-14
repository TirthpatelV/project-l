import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { PaymentsManager } from "@/components/admin/payments-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getLibraryRepository } from "@/lib/data/repository";

async function PaymentsLoader() {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const repo = getLibraryRepository();
  const [payments, members] = await Promise.all([
    repo.getPayments(),
    repo.getMembers(),
  ]);

  return (
    <AdminShell admin={admin}>
      <PaymentsManager initialPayments={payments} members={members} />
    </AdminShell>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading payments ledger...
        </div>
      }
    >
      <PaymentsLoader />
    </Suspense>
  );
}
