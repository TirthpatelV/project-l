import type { NextRequest } from "next/server";
import { withAdmin } from "@/lib/api-helpers";
import { computeDashboardStats } from "@/lib/business-rules";
import { getLibraryRepository } from "@/lib/data/repository";
import type { AddSeatInput, RowColorKey } from "@/lib/types";

export async function GET() {
  return withAdmin(async () => {
    const repo = getLibraryRepository();
    const [seats, members, history, siteContent] = await Promise.all([
      repo.getSeatsWithDetails(),
      repo.getMembers(),
      repo.getSeatHistory(20),
      repo.getSiteContent(),
    ]);
    const stats = computeDashboardStats(seats);
    return { seats, stats, members, history, rowColors: siteContent.rowColors || {} };
  });
}

export async function POST(request: NextRequest) {
  return withAdmin(async (adminEmail) => {
    const body = (await request.json()) as AddSeatInput;
    const repo = getLibraryRepository();
    const seats = await repo.addSeats(body, adminEmail);
    if (body.rowColor && body.rowLabel?.trim()) {
      const siteContent = await repo.getSiteContent();
      const normalizedRow = body.rowLabel.trim().toUpperCase();
      await repo.updateSiteContent({
        ...siteContent,
        rowColors: {
          ...(siteContent.rowColors || {}),
          [normalizedRow]: body.rowColor,
        },
      });
    }
    const stats = await repo.getDashboardStats();
    return { seat: seats[0], seats, stats };
  });
}

export async function DELETE(request: NextRequest) {
  return withAdmin(async (adminEmail) => {
    const body = (await request.json()) as { seatIds?: string[] };
    const repo = getLibraryRepository();
    const removedCount = await repo.removeSeats(body.seatIds || [], adminEmail);
    const stats = await repo.getDashboardStats();
    return { removedCount, stats };
  });
}

export async function PATCH(request: NextRequest) {
  return withAdmin(async (adminEmail) => {
    const body = (await request.json()) as {
      rowLabel?: string;
      zone?: string;
      rowColor?: RowColorKey;
    };
    const repo = getLibraryRepository();
    const normalizedRow = (body.rowLabel || "").trim().toUpperCase();
    const updatedCount = await repo.updateRowZone(
      normalizedRow,
      body.zone || "",
      adminEmail
    );
    if (body.rowColor && normalizedRow) {
      const siteContent = await repo.getSiteContent();
      await repo.updateSiteContent({
        ...siteContent,
        rowColors: {
          ...(siteContent.rowColors || {}),
          [normalizedRow]: body.rowColor,
        },
      });
    }
    return { updatedCount };
  });
}
