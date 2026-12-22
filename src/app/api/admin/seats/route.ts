import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { AddSeatInput } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const [seats, stats, members, history] = await Promise.all([
      repo.getSeatsWithDetails(),
      repo.getDashboardStats(),
      repo.getMembers(),
      repo.getSeatHistory(20),
    ]);
    return { seats, stats, members, history };
  });
}

export async function POST(request: NextRequest) {
  return withAdmin(async (adminEmail) => {
    const body = (await request.json()) as AddSeatInput;
    const repo = getLibraryRepository();
    const seats = await repo.addSeats(body, adminEmail);
    const stats = await repo.getDashboardStats();
    return { seat: seats[0], seats, stats };
  });
}

export async function DELETE(request: NextRequest) {
  return withAdmin(async (adminEmail) => {
    const body = (await request.json()) as { seatIds?: string[] };
    const repo = getLibraryRepository();
    const removedCount = await repo.removeSeats(body.seatIds || [], adminEmail);
    const stats = await repo.getDashboardStats();
    return { removedCount, stats };
  });
}
