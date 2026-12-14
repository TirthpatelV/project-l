import { connection, NextResponse } from "next/server";
import { getLibraryRepository } from "@/lib/data/repository";

export async function GET() {
  await connection();
  try {
    const repo = getLibraryRepository();
    const availability = await repo.getPublicAvailability();
    return NextResponse.json(availability, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Public availability error:", error);
    return NextResponse.json(
      { error: "Unable to load seat availability." },
      { status: 500 }
    );
  }
}
