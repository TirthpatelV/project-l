import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function GET(request: NextRequest) {
  return withAdmin(async () => {
    const limitParam = request.nextUrl.searchParams.get("limit");
    const limit = limitParam ? Math.min(500, Math.max(10, Number(limitParam))) : 150;
    const repo = getLibraryRepository();
    const history = await repo.getSeatHistory(limit);
    return { history };
  });
}

export async function DELETE(request: NextRequest) {
  return withAdmin(async () => {
    const body = (await request.json()) as { id?: string; clearAll?: boolean };
    const repo = getLibraryRepository();
    if (body.clearAll) {
      await repo.clearHistory();
      return { cleared: true };
    }
    if (!body.id) {
      throw new Error("History entry id is required.");
    }
    await repo.deleteHistoryEntry(body.id);
    return { deleted: true };
  });
}
