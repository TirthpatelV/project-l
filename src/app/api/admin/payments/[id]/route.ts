import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { PaymentStatus } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const body = (await request.json()) as { status: PaymentStatus };
    const repo = getLibraryRepository();
    const payment = await repo.updatePaymentStatus(id, body.status);
    return { payment };
  });
}
