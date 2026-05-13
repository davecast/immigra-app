# System Architecture — Tax App UI

> **Spec Version:** 1.0
> **Companion docs:** `ui-design-system.md`, `component-spec.md`, `data-models.md`
> **Stack:** Next.js 16.2 (App Router) · React 19.2 · TypeScript 5.9 · Tailwind CSS v4 · Firebase 12 (client) + firebase-admin 13 (server) · `react-markdown` 10 + `remark-gfm` 4 · Bun for local dev (Yarn lock kept for parity)

This document is the **non-visual blueprint** for the Tax App UI: folder layout, routing, server/client boundaries, state management, networking, authentication, environment configuration, and build / lint / typecheck pipelines.

---

## 1. Folder Structure

```
taxapp-ui/
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Root layout: AuthProvider, GA, fonts
│   ├── page.tsx                      # `/` — server-guarded chat shell
│   ├── login/
│   │   └── page.tsx                  # `/login` — server-guarded auth screen
│   ├── privacy-policy/
│   │   └── page.tsx                  # `/privacy-policy` — light-theme legal doc
│   ├── absolute_import_dummy_page/
│   │   └── page.tsx                  # smoke-test page for absolute imports
│   └── api/                          # Next.js Route Handlers
│       ├── auth/
│       │   ├── session/route.ts      # POST: create httpOnly session cookie
│       │   ├── logout/route.ts       # POST: clear cookie + revoke refresh tokens
│       │   └── me/route.ts           # GET:  verify cookie, return AuthUser
│       ├── chat/route.ts             # POST: SSE proxy to Python backend
│       └── health/route.ts           # GET:  proxy backend health
│
├── components/                       # All React components
│   ├── index.ts                      # 🔁 root barrel re-export
│   ├── ui/                           # atomic primitives
│   │   ├── Button.tsx · Input.tsx · Text.tsx · Icon.tsx · index.ts
│   ├── auth/
│   │   ├── AuthProvider.tsx · LoginForm.tsx · LoginPageContent.tsx · index.ts
│   ├── chat/
│   │   ├── Chat.tsx · ChatInput.tsx · ChatMessageList.tsx · index.ts
│   ├── absoluteImportDummyComponents/AbsoluteImportDummyComponent.tsx
│   ├── Sidebar.tsx                   # collapsible left rail
│   └── SettingsModal.tsx             # settings overlay
│
├── hooks/
│   ├── index.ts                      # barrel
│   └── useChat.ts                    # streaming chat state machine
│
├── lib/                              # server-leaning, no React
│   ├── auth/session.ts               # cookie config + verify helpers (server-only)
│   └── firebase/
│       ├── client.ts                 # browser-side Firebase init (lazy)
│       └── admin.ts                  # firebase-admin init (server-only)
│
├── config/
│   ├── env.ts                        # APP_ENV → backendUrl resolution
│   ├── constants.ts                  # API_ROUTES, suggestion prompts, magic numbers
│   └── index.ts                      # barrel
│
├── types/
│   └── index.ts                      # all shared TS interfaces (Message, Source, …)
│
├── utils/
│   └── index.ts                      # uid(), isMobile()
│
├── styles/
│   └── globals.css                   # Tailwind import + tokens + scrollbar + .prose-chat
│
├── public/                           # static assets
│   ├── favicon.{ico,png,svg}
│   └── taxapp.{png,svg}
│
├── docs/
│   └── firebase-console-setup.md
│
├── project-blueprints/               # 📦 these specs (this folder)
│
├── tailwind.config.ts                # color + font tokens
├── postcss.config.mjs                # Tailwind v4 PostCSS plugin
├── eslint.config.mjs                 # Flat config, extends next/core-web-vitals + next/typescript
├── tsconfig.json                     # strict; baseUrl ".", "@/*" path alias
├── next.config.ts                    # devIndicators: false; rewrites /python-api/* → backend
├── next-env.d.ts
├── package.json                      # see §6
├── README.md                         # local setup
├── AGENTS.md / CLAUDE.md             # repo-level rules (delegate to AGENTS.md)
├── .env.example                      # required env vars
└── bun.lock / yarn.lock              # both are kept; bun is canonical
```

> **Naming conventions**
> - Folders: `kebab-case` for routes (`privacy-policy`), `camelCase` for non-route component groupings (`absoluteImportDummyComponents`).
> - React components: `PascalCase.tsx`, default export only when tooling demands it (otherwise named export).
> - Hooks: `useXxx.ts`.
> - Types: live in `/types/index.ts` (single barrel) — never colocate with components.
> - Constants: `UPPER_SNAKE_CASE` in `/config/constants.ts`.

---

## 2. Path Aliases & Imports

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] }
  }
}
```

This means every import uses the `@/` alias from the workspace root:

```ts
import { Button, Sidebar, useAuth } from "@/components";
import { useChat }                  from "@/hooks";
import { API_ROUTES, envConfig }    from "@/config";
import type { Message, Source }     from "@/types";
import { verifySessionFromCookies } from "@/lib/auth/session";
```

> **Rule:** never import from a file deeper than its barrel. The presence of `AbsoluteImportDummyComponent` exists specifically to assert this contract.

---

## 3. Routing Map

| Route                              | File                                       | Type    | Auth required | Notes                                                     |
| ---------------------------------- | ------------------------------------------ | ------- | ------------- | --------------------------------------------------------- |
| `/`                                | `app/page.tsx`                             | Server  | ✅ (server-checked → `/login` if missing) | Renders `<Chat />`. |
| `/login`                           | `app/login/page.tsx`                       | Server  | ❌ (server redirects to `/` if session exists) | Renders `<LoginPageContent />`. |
| `/privacy-policy`                  | `app/privacy-policy/page.tsx`              | Server  | ❌            | White (light-theme) marketing-style legal page. |
| `/absolute_import_dummy_page`      | `app/absolute_import_dummy_page/page.tsx`  | Server  | ❌            | Dev-only sanity check.                                   |
| `POST /api/auth/session`           | `app/api/auth/session/route.ts`            | Handler | n/a (creates session) | Body: `{ idToken }`. Verifies + sets `httpOnly` session cookie. |
| `POST /api/auth/logout`            | `app/api/auth/logout/route.ts`             | Handler | optional      | Deletes cookie + revokes refresh tokens (best effort).    |
| `GET  /api/auth/me`                | `app/api/auth/me/route.ts`                 | Handler | ✅ (cookie)   | Returns `{ authenticated, user: AuthUser }` or 401.       |
| `POST /api/chat`                   | `app/api/chat/route.ts`                    | Handler | ✅ (cookie)   | Forwards to Python backend with `X-Auth-User-*` headers, streams SSE back. |
| `GET  /api/health`                 | `app/api/health/route.ts`                  | Handler | ❌            | Proxy to backend `/api/health`; returns `{ status, doc_count }`. |
| Rewrite `/python-api/*`            | `next.config.ts`                           | Rewrite | ❌            | Maps `/python-api/{path}` → `${envConfig.backendUrl}/{path}`. Useful for browser → backend direct calls (currently unused by client code, kept for parity). |

### Server-Side Guard Pattern

Every protected page uses the same guard:

```tsx
import { redirect } from "next/navigation";
import { verifySessionFromCookies } from "@/lib/auth/session";

export default async function Page() {
  const session = await verifySessionFromCookies();
  if (!session) redirect("/login"); // or redirect("/") for /login itself when present
  return <Chat />;
}
```

This is the **only** place authentication is enforced for page routes; client-side `useAuth` is for UX, not security.

---

## 4. Layout & Provider Composition

`app/layout.tsx` is the **only** root layout. It:

1. Loads the Geist sans + mono fonts via `next/font/google` and exposes them as CSS variables on `<html>`.
2. Imports `@/styles/globals.css`.
3. Wraps `{children}` in `<AuthProvider>`.
4. Renders Google Analytics scripts (id `G-C2EXYN8BMN`) using `next/script` with `strategy="afterInteractive"`.
5. Sets metadata: title `"Tax App | The tax accountant's sidekick"`, description identical, icon `/favicon.ico`.

```tsx
<html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
  <body className="min-h-full flex flex-col">
    <AuthProvider>{children}</AuthProvider>
  </body>
  <Script src="https://www.googletagmanager.com/gtag/js?id=G-C2EXYN8BMN" strategy="afterInteractive" />
  <Script id="google-analytics" strategy="afterInteractive">{`
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-C2EXYN8BMN');
  `}</Script>
</html>
```

> **Note:** there is no per-route layout — `/privacy-policy` defines its own `<main>` styling and overrides the dark theme inline. New pages must do likewise if they need a different background.

---

## 5. State Management Strategy

The app deliberately uses **React-only primitives**. No Redux, Zustand, Jotai, Context-API state stores beyond `AuthContext`.

| Concern                | Mechanism                                                                 |
| ---------------------- | ------------------------------------------------------------------------- |
| Auth (user, isLoading) | `AuthContext` from `<AuthProvider>` (`/me` polled on mount)               |
| Chat state             | `useChat({ topK })` hook — local React state + refs                       |
| UI state               | `useState` inside `<Chat />` (`sidebarOpen`, `settingsOpen`, `topK`, `showSources`, `backendStatus`, `docCount`) |
| Streaming buffer       | `ReadableStream.getReader()` + `TextDecoder` inside `useChat`             |
| Markdown render perf   | `useMemo([content])` per assistant bubble; `memo()` wrapping              |
| Latest values in async | `useRef` mirrors (`historyRef`, `activeIdRef`, `isLoadingRef`, `conversationsRef`) |

### `useChat` (hook contract)

```ts
useChat({ topK }: { topK: number }) → {
  messages:             Message[];
  isLoading:            boolean;
  error:                string | null;
  sendMessage:          (text: string) => Promise<void>;
  clearMessages:        () => void;
  conversations:        Conversation[];
  activeConversationId: string | null;
  selectConversation:   (id: string) => void;
}
```

Implementation rules (verbatim from `hooks/useChat.ts`):

1. `sendMessage` early-exits when `text.trim()` is empty or `isLoadingRef.current` is true.
2. If no active conversation, generates one via `uid()` and prepends a `Conversation` with title `text.slice(0, CONVERSATION_TITLE_PREVIEW_LENGTH) + "…"` (40 chars). Otherwise reuses the active id.
3. Appends a user `Message` and a placeholder assistant `Message` (with `phaseLabel: "Connecting to assistant"`) before any network call.
4. Posts to `API_ROUTES.chat` with body `{ message: text, history: historyRef.current.slice(-CHAT_HISTORY_WINDOW), top_k: topK }`. `CHAT_HISTORY_WINDOW = 20`. `credentials: "include"`.
5. Reads SSE-style `data: { … }\n` lines. Recognized event types:
   - `phase`     → updates `phaseLabel`.
   - `text`      → appends `event.content` to in-flight `fullAnswer`.
   - `sources`   → captures `event.sources`.
   - `done`      → no-op (loop continues until stream ends).
   - `error`     → `throw new Error(event.message)`.
6. After the stream ends, the assistant `Message` is finalized (`content`, `sources`, `phaseLabel: undefined`) and the conversation snapshot in `conversations` is updated with the latest messages + history.
7. On error: `error` state is set and the assistant message becomes `"Sorry, an error occurred. Please try again."`.
8. `clearMessages()` clears messages, error, history, active id.
9. `selectConversation(id)` rehydrates `messages` + `historyRef` from the matching `Conversation`.

> **Persistence note:** conversations are **in-memory only** (lost on reload). If persistence is needed in the future, persist `conversations` from the hook to `localStorage` or a backend.

---

## 6. Tooling, Build, and Scripts

`package.json`:

```json
{
  "name": "taxapp-ui-v1",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev":       "next dev",
    "build":     "next build",
    "start":     "next start",
    "lint":      "eslint",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "firebase":         "^12.12.1",
    "firebase-admin":   "^13.8.0",
    "next":             "16.2.3",
    "react":            "19.2.4",
    "react-dom":        "19.2.4",
    "react-markdown":   "10.1.0",
    "remark-gfm":       "4.0.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "4.2.2",
    "@types/node":          "20.19.39",
    "@types/react":         "19.2.14",
    "@types/react-dom":     "19.2.3",
    "eslint":               "9.39.4",
    "eslint-config-next":   "16.2.3",
    "autoprefixer":         "10.5.0",
    "postcss":              "8.5.10",
    "tailwindcss":          "4.2.2",
    "typescript":           "5.9.3"
  },
  "engines": { "node": ">=20.9.0" }
}
```

> **Tailwind v4 specifics:** there is no `@tailwindcss/cli`. Instead the PostCSS plugin `@tailwindcss/postcss` is wired in `postcss.config.mjs`, and `styles/globals.css` includes both `@import "tailwindcss";` and `@config "../tailwind.config.ts";` so the legacy JS config-based theme + content globs continue to work.

`next.config.ts`:

```ts
import type { NextConfig } from "next";
import { envConfig } from "@/config/env";

const nextConfig: NextConfig = {
  devIndicators: false, // hides the dev "lightning bolt" widget
  async rewrites() {
    return [
      { source: "/python-api/:path*", destination: `${envConfig.backendUrl}/:path*` },
    ];
  },
};
export default nextConfig;
```

`eslint.config.mjs` (flat config):

```ts
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs     from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**", "out/**", "build/**", "next-env.d.ts",
    ".do_not_commit/**",
  ]),
]);
```

Validation pipeline (must all pass):

```bash
bun install
bun run lint
bun run typecheck
bun run build
```

---

## 7. Environment Variables

| Variable                                | Scope    | Purpose                                                       |
| --------------------------------------- | -------- | ------------------------------------------------------------- |
| `APP_ENV` / `NEXT_PUBLIC_APP_ENV`       | both     | Selects `envConfigs[APP_ENV]`. Allowed: `local`, `development`, `staging`, `production`. |
| `NEXT_PUBLIC_FIREBASE_API_KEY`          | client   | Firebase Web SDK init                                         |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`      | client   | Firebase Web SDK init                                         |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`       | client   | Firebase Web SDK init                                         |
| `NEXT_PUBLIC_FIREBASE_APP_ID`           | client   | Firebase Web SDK init                                         |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`   | client   | Optional (no current code use)                                |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | client | Optional (no current code use)                                |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`   | client   | Optional (no current code use)                                |
| `FIREBASE_PROJECT_ID`                   | server   | firebase-admin init                                           |
| `FIREBASE_CLIENT_EMAIL`                 | server   | firebase-admin init                                           |
| `FIREBASE_PRIVATE_KEY`                  | server   | firebase-admin init (literal `\n` is replaced with newlines)  |
| `FIREBASE_SESSION_COOKIE_NAME`          | server   | Optional override (default: `taxapp_session`)                 |
| `FIREBASE_SESSION_MAX_AGE_MS`           | server   | Optional override (default: 432 000 000 ms = 5 days)          |

`config/env.ts` rules:

- Resolution order: `APP_ENV` → `NEXT_PUBLIC_APP_ENV` → fallback `"development"`.
- Unknown values fall back to `"development"` with a console warning.
- `envConfigs` is hard-coded with these backend URLs:
  - `local`       → `http://127.0.0.1:8000`
  - `development` → `https://api.taxapp.dev`
  - `staging`     → `https://api.taxapp.dev`
  - `production`  → `https://api.taxapp.dev`

> The client **never** calls the Python backend directly. All chat / health requests go through `/api/chat` and `/api/health`, which read `envConfig.backendUrl` server-side.

### 7.1 Client-side `NEXT_PUBLIC_*` access rule (REQUIRED)

Next.js inlines `NEXT_PUBLIC_*` env vars into the browser bundle **only at literal `process.env.NAME` references**. Dynamic property access (`process.env[name]`, destructuring, computed keys) is **not** statically replaced and resolves to `undefined` in the browser at runtime — even when the variable is present in `.env.local`.

- In any `"use client"` module (notably `lib/firebase/client.ts`), every `NEXT_PUBLIC_*` read MUST be a literal expression: `process.env.NEXT_PUBLIC_FIREBASE_API_KEY`.
- A generic helper like `requireEnv(name: string)` that does `process.env[name]` is **forbidden in client code**. Use it only in server-only modules where `process.env` is the real Node runtime env.
- The correct pattern in client code is to pass the looked-up value (not the name) into a validator:

  ```ts
  function requireClientEnv(name: string, value: string | undefined): string {
    if (!value) throw new Error(`Missing required environment variable "${name}".`);
    return value;
  }

  const apiKey = requireClientEnv(
    "NEXT_PUBLIC_FIREBASE_API_KEY",
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  );
  ```

- After changing `.env.local`, the `next dev` server must be restarted; `NEXT_PUBLIC_*` values are baked into the client bundle at compile time, not read at request time.

---

## 8. Authentication Architecture

### 8.1 Flow

```
┌──────────┐  email-link / Google popup   ┌─────────────────┐
│ Browser  │ ─────────────────────────────▶│ Firebase Web    │
└──────────┘                               └────────┬────────┘
       │ ID token (forced refresh)                  │
       ▼                                            │
┌────────────────────────┐ httpOnly cookie  ┌───────▼─────────┐
│ POST /api/auth/session │ ───────────────▶ │ Firebase Admin  │
└────────────────────────┘                  │  verifyIdToken  │
                                            │  createSession  │
                                            └─────────────────┘
       ▲                                            │
       │ on every protected request                 │
┌────────────────────────┐                          │
│ verifySessionFromCookies(cookieStore.get(name))   │
└────────────────────────┘ ◀──────────── Firebase Admin verifySessionCookie(true)
```

### 8.2 Server helpers (`lib/auth/session.ts`, `server-only`)

- `getSessionCookieName()` → env override or `taxapp_session`.
- `getSessionMaxAgeMs()` → env override (validates positive number) or 5 days.
- `getSessionCookieConfig()` → `{ name, maxAgeMs, maxAgeSeconds }`.
- `toAuthUser(decoded)` → `{ uid, email ?? null, name ?? null, picture ?? null }`.
- `verifySessionFromCookies()` → reads cookie, calls `auth.verifySessionCookie(value, true)` (with refresh-token check), returns `DecodedIdToken | null`.

### 8.3 Cookie config (set in `app/api/auth/session/route.ts`)

```ts
cookieStore.set(name, sessionCookie, {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge:   maxAgeSeconds,
  path:     "/",
});
```

### 8.4 Client SDK (`lib/firebase/client.ts`, `"use client"`)

- Lazy singleton: `getFirebaseAuth()` returns `Auth` from a memoized `initializeApp(getClientFirebaseConfig())`.
- Each missing required `NEXT_PUBLIC_FIREBASE_*` variable (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`) produces a clear `Error`.
- All `NEXT_PUBLIC_*` reads MUST be literal `process.env.NEXT_PUBLIC_FIREBASE_*` expressions so Next.js can inline them into the browser bundle — see §7.1. Do **not** use a generic `requireEnv(name)` helper that does `process.env[name]` here; it will be `undefined` at runtime on the client.
- Optional vars (`STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `MEASUREMENT_ID`) are read with the same literal-access rule and only spread into the config when truthy.
- `googleAuthProvider` is a module-level `new GoogleAuthProvider()` instance.

### 8.5 Sign-out

`POST /api/auth/logout`:

1. `verifySessionFromCookies()`.
2. `cookieStore.delete(name)` (always).
3. If we had a decoded session → best-effort `auth.revokeRefreshTokens(uid)` (errors swallowed).
4. Returns `{ ok: true }`.

Client `signOut()` in `<AuthProvider>` then resets `user`/`error` to `null`. The `<Chat />` shell triggers `router.replace("/login")` + `router.refresh()`.

---

## 9. Chat / Streaming Architecture

```
┌────────────┐  POST /api/chat (cookie)  ┌────────────────────┐  POST {backend}/api/chat
│ <Chat /> ─►│ ───────────────────────▶ │ Next.js handler    │ ────────────────────────▶ Python backend
│ useChat    │                          │  - verify session  │   X-Auth-User-Uid: …
│ + EventSource-like reader             │  - inject headers  │   X-Auth-User-Email: …
└────────────┘ ◀───────────────────────  │  - stream SSE back │   X-Auth-User-Name: …
                                         └────────────────────┘
```

### `app/api/chat/route.ts` rules

- Requires session; otherwise 401 `{ error: "Authentication required." }`.
- Forwards body verbatim plus the headers above.
- On network error → 503 with `{ error: BACKEND_UNREACHABLE_ERROR_MESSAGE }`.
- On non-OK upstream → mirrors status + body.
- On success → returns `new Response(upstream.body, { headers: { Content-Type: "text/event-stream", Cache-Control: "no-cache", Connection: "keep-alive" } })` to passthrough the stream.

### `app/api/health/route.ts` rules

- `GET ${envConfig.backendUrl}${API_ROUTES.health}` with `cache: "no-store"`.
- On success → forwards JSON.
- On error → `503 { status: "offline", doc_count: 0 }`.

### Backend SSE event vocabulary (consumed by `useChat`)

```ts
type ChatEvent =
  | { type: "phase";   label: string }
  | { type: "text";    content: string }
  | { type: "sources"; sources: Source[] }
  | { type: "done" }
  | { type: "error";   message: string };
```

> Other event types are silently ignored. JSON parse failures are silently skipped (continues to the next line).

---

## 10. Networking & Data Fetching Conventions

| Concern                  | Convention                                                      |
| ------------------------ | --------------------------------------------------------------- |
| Cross-origin             | Same-origin via Next.js routes; `credentials: "include"` on every authenticated browser fetch. |
| Cache control            | Auth `/me`: `cache: "no-store"`. Health: `cache: "no-store"`.   |
| Streaming                | SSE `data: …` lines split by `\n`; partial line buffered between reads. |
| Error propagation        | Server returns JSON `{ error }` with appropriate status; client surfaces `error.message`. |
| Constants                | All URLs come from `API_ROUTES` (`/api/chat`, `/api/health`, `/api/auth/session`, `/api/auth/logout`, `/api/auth/me`). |
| Magic numbers            | Centralized in `config/constants.ts` (`CHAT_DEFAULT_TOP_K`, `CHAT_HISTORY_WINDOW`, `CONVERSATION_TITLE_PREVIEW_LENGTH`, `RANDOM_ID_SLICE_*`, `SOURCES_TEXT_PREVIEW_LENGTH`, `MESSAGE_LIST_AUTOSCROLL_DELAY_MS`, `HTTP_STATUS_SERVICE_UNAVAILABLE`). |

---

## 11. Utilities

`utils/index.ts`:

```ts
import { RANDOM_ID_SLICE_END, RANDOM_ID_SLICE_START } from "@/config";

export function uid() {
  return Math.random().toString(36).slice(RANDOM_ID_SLICE_START, RANDOM_ID_SLICE_END);
}

export function isMobile() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
}
```

> **Important:** `uid()` is used both for message ids and conversation ids; collisions are statistically rare given the 8-char base36 slice but **not** cryptographically safe. Keep as-is for parity.

---

## 12. Static Assets

| Path                 | Used in                                       | Notes                                        |
| -------------------- | --------------------------------------------- | -------------------------------------------- |
| `/favicon.ico`       | `app/layout.tsx` metadata                     |                                              |
| `/favicon.png`       | `<AssistantBubble />` avatar                  | 28×28 rendered                               |
| `/favicon.svg`       | (extra format, not currently referenced)      |                                              |
| `/taxapp.png`        | `<Chat />` header (200×56) and `<LoginForm />`(240×68) | `priority` is set in both usages         |
| `/taxapp.svg`        | (vector source, not rendered in code)         |                                              |

---

## 13. Repo Conventions Summary

- **Strict TypeScript** (`"strict": true`); no `any` unless absolutely necessary.
- **No global state library**; React state + context only.
- **No CSS-in-JS**; Tailwind utility classes only. Multi-line conditional class strings use template literals; static composition uses `[…].filter(Boolean).join(" ")`.
- **Server vs Client split:**
  - Default to server components.
  - Only mark `"use client"` when you need state, refs, browser APIs, event handlers, or React Context.
  - Server-only modules (`lib/auth/session`, `lib/firebase/admin`) start with `import "server-only";`.
- **Imports always go through barrels** via the `@/` alias.
- **No deep relative paths** (`../../../`); always absolute via `@/`.
- **No code comments** that simply restate what the code does. Comments explain non-obvious intent.
- **No emojis** in production code or copy.
- All visible copy is UTF-8 with smart quotes / em dashes (`'`, `…`, `&hellip;`, `&apos;`).

---

## 14. Build & Deployment Notes (informative)

- The app is designed to be deployed on Vercel-style infrastructure that supports the Next.js App Router and Edge/Node runtimes for route handlers (default Node — uses firebase-admin which requires Node).
- The Python backend is **not** part of this repository; the UI talks to it only through `/api/*`.
- Google Analytics is loaded inline in `app/layout.tsx`. To swap consent-managed loading or environments, gate the `<Script>` tags conditionally before deploying outside production.
