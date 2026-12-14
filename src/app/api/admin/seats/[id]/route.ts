import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async (adminEmail) => {
    const { id } = await context.params;
    const repo = getLibraryRepository();
    await repo.removeSeat(id, adminEmail);
    const stats = await repo.getDashboardStats();
    return { success: true, stats };
  });
}
