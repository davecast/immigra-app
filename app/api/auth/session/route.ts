import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getAdminAuth } from "@/lib/firebase/admin";
import { getSessionCookieConfig } from "@/lib/auth/session";

export async function POST(request: Request) {
  let payload: { idToken?: unknown } = {};
  try {
    payload = (await request.json()) as { idToken?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const idToken = typeof payload?.idToken === "string" ? payload.idToken : "";
  if (!idToken) {
    return NextResponse.json({ error: "Missing idToken." }, { status: 400 });
  }

  const { name, maxAgeMs, maxAgeSeconds } = getSessionCookieConfig();

  try {
    const auth = getAdminAuth();
    await auth.verifyIdToken(idToken);
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: maxAgeMs });

    const cookieStore = await cookies();
    cookieStore.set(name, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: maxAgeSeconds,
      path: "/",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create session.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
