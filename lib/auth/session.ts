import "server-only";

import { cookies } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";

import { getAdminAuth } from "@/lib/firebase/admin";
import type { AuthUser } from "@/types";

const DEFAULT_SESSION_COOKIE_NAME = "taxapp_session";
const DEFAULT_SESSION_MAX_AGE_MS  = 1000 * 60 * 60 * 24 * 5;

const MS_PER_SECOND = 1000;

export function getSessionCookieName(): string {
  const override = process.env.FIREBASE_SESSION_COOKIE_NAME;
  return override && override.length > 0 ? override : DEFAULT_SESSION_COOKIE_NAME;
}

export function getSessionMaxAgeMs(): number {
  const override = process.env.FIREBASE_SESSION_MAX_AGE_MS;
  if (!override) return DEFAULT_SESSION_MAX_AGE_MS;

  const parsed = Number(override);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_SESSION_MAX_AGE_MS;
  }
  return parsed;
}

export interface SessionCookieConfig {
  name: string;
  maxAgeMs: number;
  maxAgeSeconds: number;
}

export function getSessionCookieConfig(): SessionCookieConfig {
  const name = getSessionCookieName();
  const maxAgeMs = getSessionMaxAgeMs();
  return {
    name,
    maxAgeMs,
    maxAgeSeconds: Math.floor(maxAgeMs / MS_PER_SECOND),
  };
}

export function toAuthUser(decoded: DecodedIdToken): AuthUser {
  return {
    uid:     decoded.uid,
    email:   decoded.email   ?? null,
    name:    decoded.name    ?? null,
    picture: decoded.picture ?? null,
  };
}

export async function verifySessionFromCookies(): Promise<DecodedIdToken | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(getSessionCookieName());
  if (!cookie?.value) return null;

  try {
    return await getAdminAuth().verifySessionCookie(cookie.value, true);
  } catch {
    return null;
  }
}
