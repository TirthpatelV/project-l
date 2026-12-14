import { connection, NextResponse } from "next/server";
import { requireAdmin } from "./auth";
import { BusinessRuleError } from "./business-rules";

export function handleApiError(error: unknown) {
  if (error instanceof Error && error.message === "UNAUTHORIZED_ADMIN") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: 401 }
    );
  }
  if (error instanceof BusinessRuleError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  console.error("API Error:", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}

export async function withAdmin<T>(
  handler: (adminEmail: string) => Promise<T>
): Promise<NextResponse> {
  await connection();
  try {
    const admin = await requireAdmin();
    const result = await handler(admin.email);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
