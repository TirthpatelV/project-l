import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { getLibraryRepository } from "@/lib/data/repository";
import type { CreateMemberInput } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const members = await repo.getMembers();
    return { members };
  });
}

export async function POST(request: NextRequest) {
  return withAdmin(async () => {
    const body = (await request.json()) as CreateMemberInput;
    const repo = getLibraryRepository();
    const member = await repo.createMember(body);
    return { member };
  });
}
