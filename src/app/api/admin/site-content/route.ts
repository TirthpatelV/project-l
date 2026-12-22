import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { SiteContent } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const content = await repo.getSiteContent();
    return { content };
  });
}

export async function PUT(request: NextRequest) {
  return withAdmin(async () => {
    const body = (await request.json()) as { content: SiteContent };
    const repo = getLibraryRepository();
    const content = await repo.updateSiteContent(body.content);
    revalidatePath("/");
    return { content };
  });
}
