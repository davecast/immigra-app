import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getAdminAuth } from "@/lib/firebase/admin";
import { getSessionCookieName, verifySessionFromCookies } from "@/lib/auth/session";

export async function POST() {
  const decoded = await verifySessionFromCookies();

  const cookieStore = await cookies();
  cookieStore.delete(getSessionCookieName());

  if (decoded?.uid) {
    try {
      await getAdminAuth().revokeRefreshTokens(decoded.uid);
    } catch {
      // best-effort: swallow revocation failures
    }
  }

  return NextResponse.json({ ok: true });
}
