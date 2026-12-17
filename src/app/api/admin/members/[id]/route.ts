import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const body = (await request.json()) as {
      monthlyFee: number;
      planName?: string;
    };
    const repo = getLibraryRepository();
    const member = await repo.updateMemberFee(
      id,
      Number(body.monthlyFee),
      body.planName
    );
    return { member };
  });
}
