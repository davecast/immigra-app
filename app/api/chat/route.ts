import { NextResponse } from "next/server";

import { API_ROUTES, BACKEND_UNREACHABLE_ERROR_MESSAGE, envConfig } from "@/config";
import { toAuthUser, verifySessionFromCookies } from "@/lib/auth/session";

export async function POST(request: Request) {
  const decoded = await verifySessionFromCookies();
  if (!decoded) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const user = toAuthUser(decoded);
  const body = await request.text();

  let upstream: Response;
  try {
    upstream = await fetch(`${envConfig.backendUrl}${API_ROUTES.chat}`, {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "X-Auth-User-Uid":   user.uid,
        "X-Auth-User-Email": user.email ?? "",
        "X-Auth-User-Name":  user.name  ?? "",
      },
      body,
    });
  } catch {
    return NextResponse.json(
      { error: BACKEND_UNREACHABLE_ERROR_MESSAGE },
      { status: 503 },
    );
  }

  if (!upstream.ok) {
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection":    "keep-alive",
    },
  });
}
