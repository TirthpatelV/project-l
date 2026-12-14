import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { RecordPaymentInput } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const [payments, members] = await Promise.all([
      repo.getPayments(),
      repo.getMembers(),
    ]);
    return { payments, members };
  });
}

export async function POST(request: NextRequest) {
  return withAdmin(async () => {
    const body = (await request.json()) as RecordPaymentInput;
    const repo = getLibraryRepository();
    const payment = await repo.recordPayment(body);
    return { payment };
  });
}
