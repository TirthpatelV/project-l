import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async (adminEmail) => {
    const { id } = await context.params;
    const body = (await request.json()) as { monthlyFee: number };
    const repo = getLibraryRepository();
    const seat = await repo.updateSeatMonthlyFee(id, Number(body.monthlyFee), adminEmail);
    return { seat };
  });
}
