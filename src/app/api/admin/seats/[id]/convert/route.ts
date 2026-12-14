import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async (adminEmail) => {
    const { id } = await context.params;
    const repo = getLibraryRepository();
    const seat = await repo.convertReservedToOccupied(id, adminEmail);
    const stats = await repo.getDashboardStats();
    return { seat, stats };
  });
}
