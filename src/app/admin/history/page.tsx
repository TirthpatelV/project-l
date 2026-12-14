import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { HistoryViewer } from "@/components/admin/history-viewer";
import { getCurrentAdmin } from "@/lib/auth";
import { getLibraryRepository } from "@/lib/data/repository";

async function HistoryLoader() {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const repo = getLibraryRepository();
  const history = await repo.getSeatHistory(200);

  return (
    <AdminShell admin={admin}>
      <HistoryViewer initialHistory={history} />
    </AdminShell>
  );
}

export default function AdminHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading seat assignment history...
        </div>
      }
    >
      <HistoryLoader />
    </Suspense>
  );
}
