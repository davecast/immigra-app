"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
} from "firebase/auth";

import { Button, Input } from "@/components";
import { API_ROUTES } from "@/config";
import { getFirebaseAuth, googleAuthProvider } from "@/lib/firebase/client";

const EMAIL_LINK_STORAGE_KEY = "taxapp.emailLinkSignIn";

const EMAIL_LINK_UNAVAILABLE_ERROR_CODES = new Set<string>([
  "auth/operation-not-allowed",
  "auth/unauthorized-continue-uri",
  "auth/invalid-continue-uri",
  "auth/missing-continue-uri",
]);

const EMAIL_LINK_UNAVAILABLE_MESSAGE =
  "Email-link sign in is unavailable right now. Please use Google to continue.";

async function createServerSession(idToken: string): Promise<void> {
  const res = await fetch(API_ROUTES.authSession, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    let message = "Sign-in failed.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // body was not JSON; keep the default message
    }
    throw new Error(message);
  }
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M21.805 10.023H12v3.955h5.618c-.242 1.272-.967 2.35-2.053 3.074v2.551h3.318c1.945-1.79 3.062-4.432 3.062-7.573 0-.67-.06-1.314-.14-1.997z" />
      <path fill="#34A853" d="M12 22c2.78 0 5.113-.92 6.816-2.497l-3.318-2.551c-.922.618-2.102.983-3.498.983-2.688 0-4.964-1.815-5.779-4.255H2.797v2.674A10 10 0 0 0 12 22z" />
      <path fill="#FBBC05" d="M6.221 13.68A6 6 0 0 1 5.9 12c0-.585.102-1.151.321-1.68V7.646H2.797A10 10 0 0 0 2 12c0 1.61.383 3.131 1.076 4.354z" />
      <path fill="#EA4335" d="M12 6.065c1.514 0 2.874.52 3.943 1.542l2.958-2.959C17.109 2.976 14.777 2 12 2A10 10 0 0 0 2.797 7.646l3.424 2.674C7.036 7.88 9.312 6.065 12 6.065z" />
    </svg>
  );
}

function getErrorCode(err: unknown): string | null {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (typeof window === "undefined") return;
    if (!isSignInWithEmailLink(auth, window.location.href)) return;

    const stored = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY);
    if (!stored) {
      // Surface the missing-email-link error immediately on mount so the
      // user sees the guidance instead of a silent hang. Synchronizing
      // the URL state with React error state is the effect's purpose.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("For security, re-enter your email and press Continue with email.");
      return;
    }

    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      setNotice(null);
      try {
        const cred = await signInWithEmailLink(auth, stored, window.location.href);
        window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
        const idToken = await cred.user.getIdToken(true);
        await createServerSession(idToken);
        if (cancelled) return;
        router.replace("/");
        router.refresh();
      } catch (err) {
        if (cancelled) return;
        setError(getErrorMessage(err, "Email sign-in failed."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleEmailContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      const auth = getFirebaseAuth();
      await sendSignInLinkToEmail(auth, trimmed, {
        url: `${window.location.origin}/login`,
        handleCodeInApp: true,
      });
      window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, trimmed);
      setNotice("We sent you a secure sign-in link. Check your inbox to continue.");
    } catch (err) {
      const code = getErrorCode(err);
      if (code && EMAIL_LINK_UNAVAILABLE_ERROR_CODES.has(code)) {
        setError(EMAIL_LINK_UNAVAILABLE_MESSAGE);
      } else {
        setError(getErrorMessage(err, "Something went wrong. Please try again."));
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      const auth = getFirebaseAuth();
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken(true);
      await createServerSession(idToken);
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Sign-in failed."));
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-rh-dark px-4 py-10 text-rh-white">
      <div className="mx-auto flex min-h-[80vh] w-full max-w-5xl items-center justify-center">
        <section className="flex w-full max-w-xl flex-col items-center text-center">
          <Image
            src="/taxapp.png"
            alt="Tax App"
            width={240}
            height={68}
            className="h-12 w-auto object-contain"
            priority
          />

          <h1 className="mt-8 text-4xl font-semibold tracking-tight text-rh-white sm:text-5xl">
            Think tax smart, file faster.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-rh-cool-gray sm:text-base">
            Brainstorm tax scenarios in chat and move from insight to client-ready answers with Tax App.
          </p>

          <div className="mt-8 w-full max-w-md rounded-2xl border border-rh-border bg-rh-surface p-6 shadow-xl">
            <Button
              type="button"
              variant="outline"
              fullWidth
              disabled={isLoading}
              onClick={handleGoogleAuth}
            >
              <GoogleIcon />
              Continue with Google
            </Button>

            <div className="my-4 flex items-center gap-3 text-xs text-rh-cool-gray">
              <div className="h-px flex-1 bg-rh-border" />
              <span>or</span>
              <div className="h-px flex-1 bg-rh-border" />
            </div>

            <form onSubmit={handleEmailContinue} className="space-y-3">
              <Input
                value={email}
                onChange={setEmail}
                type="email"
                placeholder="Enter your email address"
                disabled={isLoading}
              />

              {notice && <p className="text-sm text-rh-cool-gray">{notice}</p>}
              {error  && <p className="text-sm text-red-400">{error}</p>}

              <Button
                type="submit"
                variant="default"
                fullWidth
                disabled={isLoading || !email.trim()}
              >
                {isLoading ? "Please wait..." : "Continue with Email"}
              </Button>
            </form>

            <p className="mt-4 text-xs leading-relaxed text-rh-cool-gray">
              By continuing, you acknowledge Tax App&apos;s{" "}
              <a className="text-rh-lime hover:underline" href="/privacy-policy" target="_blank" rel="noreferrer">Policy</a>
              {" "}and{" "}
              <a className="text-rh-lime hover:underline" href="/privacy-policy" target="_blank" rel="noreferrer">Privacy</a>
              , and agree to receive promotional emails and occasional notifications.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
