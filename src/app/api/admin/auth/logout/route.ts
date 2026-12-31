import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/server/infrastructure/security/admin-auth";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearAdminSessionCookie(response);
  return response;
}
