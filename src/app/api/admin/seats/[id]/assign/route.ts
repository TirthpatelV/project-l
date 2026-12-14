import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { AssignSeatInput } from "@/lib/types";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async (adminEmail) => {
    const { id } = await context.params;
    const body = (await request.json()) as Omit<AssignSeatInput, "seatId">;
    const repo = getLibraryRepository();
    const seat = await repo.assignSeat({ ...body, seatId: id }, adminEmail);
    const stats = await repo.getDashboardStats();
    return { seat, stats };
  });
}
