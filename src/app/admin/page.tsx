import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { SeatDashboard } from "@/components/admin/seat-dashboard";
import { getCurrentAdmin } from "@/lib/auth";
import { getLibraryRepository } from "@/lib/data/repository";

async function AdminSeatsLoader() {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const repo = getLibraryRepository();
  const [seats, stats, members, history] = await Promise.all([
    repo.getSeatsWithDetails(),
    repo.getDashboardStats(),
    repo.getMembers(),
    repo.getSeatHistory(20),
  ]);

  return (
    <AdminShell admin={admin}>
      <SeatDashboard
        initialSeats={seats}
        initialStats={stats}
        initialMembers={members}
        initialHistory={history}
      />
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] text-sm text-slate-500">
          Loading seat management dashboard...
        </div>
      }
    >
      <AdminSeatsLoader />
    </Suspense>
  );
}
