import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async (adminEmail) => {
    const { id } = await context.params;
    const body = (await request.json()) as { targetSeatId: string };
    const repo = getLibraryRepository();
    const result = await repo.transferSeat(id, body.targetSeatId, adminEmail);
    const stats = await repo.getDashboardStats();
    return { ...result, stats };
  });
}
