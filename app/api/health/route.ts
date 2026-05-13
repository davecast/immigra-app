import { NextResponse } from "next/server";

import { API_ROUTES, HTTP_STATUS_SERVICE_UNAVAILABLE, envConfig } from "@/config";

export async function GET() {
  try {
    const res = await fetch(`${envConfig.backendUrl}${API_ROUTES.health}`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { status: "offline", doc_count: 0 },
      { status: HTTP_STATUS_SERVICE_UNAVAILABLE },
    );
  }
}
