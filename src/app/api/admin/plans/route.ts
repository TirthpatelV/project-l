import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { UpdatePlanInput } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const plans = await repo.getPlans();
    return { plans };
  });
}

export async function PUT(request: NextRequest) {
  return withAdmin(async () => {
    const body = (await request.json()) as { plans: UpdatePlanInput[] };
    const repo = getLibraryRepository();
    const plans = await repo.updatePlans(body.plans || []);
    revalidatePath("/");
    return { plans };
  });
}
