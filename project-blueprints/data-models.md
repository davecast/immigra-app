# Data Models — Tax App UI

> **Spec Version:** 1.0
> **Source of Truth:** `types/index.ts`, `config/constants.ts`, `hooks/useChat.ts`, `app/api/**/route.ts`

This document is the **canonical schema reference** for every data entity that flows through the UI: domain models, API request / response payloads, streaming event shapes, configuration constants, and the conventions for serializing each over the wire.

All TypeScript snippets are **verbatim** from the codebase unless explicitly extended for clarity (any extensions are flagged).

---

## 1. Core Domain Models

Defined in `types/index.ts`.

### 1.1 `Source`

A retrieved knowledge-base chunk attached to an assistant answer.

```ts
export interface Source {
  text: string;                          // Raw chunk text returned by the retriever
  metadata: Record<string, string>;      // Free-form key/value pairs (file, form, publication, page, …)
  score: number;                         // Relevance score (typically 0–1; rendered as `score.toFixed(2)`)
}
```

**Render contract** (see `ChatMessageList.tsx → SourcesPanel`):

- Display label resolution order: `metadata.file ?? metadata.form ?? metadata.publication ?? "Source N"`.
- Body text is truncated to `SOURCES_TEXT_PREVIEW_LENGTH = 300` chars and suffixed with `"…"`.
- Sorted in the order the backend returns them; **the UI does not re-sort.**

### 1.2 `Message`

A single chat message rendered in `ChatMessageList`.

```ts
export interface Message {
  id: string;                            // 8-char base36 id from uid()
  role: "user" | "assistant";
  content: string;                       // Plain text (user) or markdown (assistant)
  sources?: Source[];                    // Only set on assistant messages after streaming completes
  phaseLabel?: string;                   // Transient UI hint shown during streaming (e.g. "Searching IRS index…")
}
```

**Lifecycle of an assistant `Message`:**

1. Created with `{ content: "", phaseLabel: "Connecting to assistant" }` immediately after the user submits.
2. `phaseLabel` is updated by SSE `phase` events while `content === ""`.
3. `content` accumulates from SSE `text` events.
4. On `done`, `phaseLabel` is cleared and `sources` is set if the stream supplied any.
5. On error, `content` is replaced with `"Sorry, an error occurred. Please try again."` and `phaseLabel` is cleared.

### 1.3 `Conversation`

An in-memory, per-tab grouping of messages. Conversations are **never persisted** — they are lost on full reload.

```ts
export interface Conversation {
  id: string;                            // uid() id; matches the first user message's session
  title: string;                         // First user message, truncated to 40 chars + "…"
  messages: Message[];                   // Snapshot of finalized messages for the conversation
  history: HistoryEntry[];               // Flat alternating list used for backend prompt context
}
```

**Title derivation:**

```ts
const title = text.length > CONVERSATION_TITLE_PREVIEW_LENGTH
  ? text.slice(0, CONVERSATION_TITLE_PREVIEW_LENGTH) + "\u2026"  // …
  : text;
```

### 1.4 `HistoryEntry`

The compressed history fed to the backend for prompt context.

```ts
export interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}
```

### 1.5 `BackendStatus`

UI-side status of the Python backend.

```ts
export type BackendStatus = "loading" | "ok" | "no_index" | "offline";
```

| Value      | Origin                                                                 | UI affordance                                |
| ---------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| `loading`  | Initial mount before `/api/health` resolves                            | Pulsing gray dot, "Connecting…"              |
| `ok`       | `/api/health` returns 200 + non-`offline` and non-`no_index` payload   | Green dot, `${docCount.toLocaleString()} documents indexed` |
| `no_index` | `/api/health` returns `data.status === "no_index"`                     | Amber dot + run-script hint                  |
| `offline`  | 503 status, `data.status === "offline"`, or thrown error               | Red dot + run-server hint, **input disabled** |

### 1.6 `AuthUser`

Decoded Firebase identity surfaced to the UI.

```ts
export interface AuthUser {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
}
```

**Construction (server, `lib/auth/session.ts`):**

```ts
export function toAuthUser(decoded: DecodedIdToken): AuthUser {
  return {
    uid:    decoded.uid,
    email:  decoded.email   ?? null,
    name:   decoded.name    ?? null,
    picture: decoded.picture ?? null,
  };
}
```

> **`<Chat />` rendering rule:** the user label in the header is `user?.email || user?.name || "Signed in"`.

---

## 2. API Contracts

All API routes are colocated under `app/api/**/route.ts`. URLs are exposed as constants:

```ts
// config/constants.ts
export const API_ROUTES = {
  chat:        "/api/chat",
  health:      "/api/health",
  authSession: "/api/auth/session",
  authLogout:  "/api/auth/logout",
  authMe:      "/api/auth/me",
} as const;
```

### 2.1 `POST /api/auth/session`

**Purpose:** exchange a Firebase ID token for an httpOnly session cookie.

**Request body**

```ts
type SessionRequestBody = { idToken?: string };
```

**Responses**

| Status | Body                                | When                                              |
| ------ | ----------------------------------- | ------------------------------------------------- |
| `200`  | `{ ok: true }`                      | Token verified & cookie set                       |
| `400`  | `{ error: "Invalid request body." }`| JSON parse failure                                |
| `400`  | `{ error: "Missing idToken." }`     | `body.idToken` falsy                              |
| `401`  | `{ error: <message> }`              | Verify / create session cookie threw              |

**Cookie set** (see system-architecture §8.3): name from `FIREBASE_SESSION_COOKIE_NAME` or `taxapp_session`; `httpOnly`; `sameSite: "lax"`; `secure` only in production; `maxAge` from env or 5 days; `path: "/"`.

### 2.2 `POST /api/auth/logout`

**Purpose:** clear the session cookie and (best-effort) revoke the user's refresh tokens.

**Request body:** none.

**Response**

```ts
{ ok: true }   // status 200, always
```

> Even if `verifySessionFromCookies()` returns `null` (no/expired cookie), the cookie is still deleted. If verification succeeded, `auth.revokeRefreshTokens(uid)` is attempted; failures are swallowed.

### 2.3 `GET /api/auth/me`

**Purpose:** verify the cookie and return the current user.

**Response (authenticated, 200)**

```ts
{
  authenticated: true,
  user: AuthUser
}
```

**Response (unauthenticated, 401)**

```ts
{ authenticated: false }
```

> The client (`AuthProvider`) treats `401` as a clean "no user" state, not an error. Other non-OK status codes throw `"Could not verify your session."`.

### 2.4 `GET /api/health`

**Purpose:** proxy backend health.

**Backend response shape (passed through verbatim)**

```ts
type HealthResponse = {
  status: "ok" | "no_index" | "offline";
  doc_count?: number;     // present when status === "ok"
};
```

**Failure mode:** when the backend cannot be reached, this route returns `{ status: "offline", doc_count: 0 }` with HTTP `503`.

### 2.5 `POST /api/chat`

**Purpose:** authenticate the caller, attach identity headers, and proxy a streaming chat completion from the Python backend.

**Request body** (verbatim from `useChat`)

```ts
type ChatRequestBody = {
  message: string;
  history: HistoryEntry[];   // last CHAT_HISTORY_WINDOW (=20) entries
  top_k:   number;           // default CHAT_DEFAULT_TOP_K (=8); user-tunable 3–15 in SettingsModal
};
```

**Outbound headers (server → backend)**

```
Content-Type:        application/json
X-Auth-User-Uid:     <session.uid>
X-Auth-User-Email:   <session.email ?? "">
X-Auth-User-Name:    <session.name  ?? "">
```

**Responses**

| Status | Content-Type           | Body                                      | When                                          |
| ------ | ---------------------- | ----------------------------------------- | --------------------------------------------- |
| `200`  | `text/event-stream`    | Passthrough of upstream SSE stream         | Successful upstream                           |
| `401`  | `application/json`     | `{ error: "Authentication required." }`    | Missing/invalid session cookie                |
| `503`  | `application/json`     | `{ error: BACKEND_UNREACHABLE_ERROR_MESSAGE }` | Upstream fetch threw                       |
| upstream code | `application/json`| Upstream body verbatim                     | Upstream returned non-OK                      |

`BACKEND_UNREACHABLE_ERROR_MESSAGE = "Could not reach the Python backend. Make sure it is running on port 8000."`.

**Response headers when streaming:**

```
Content-Type:  text/event-stream
Cache-Control: no-cache
Connection:    keep-alive
```

---

## 3. Server-Sent Event Vocabulary

The streaming response from `POST /api/chat` is parsed line-by-line in `useChat`. Each SSE line is shaped:

```
data: {"type": "...", ...}\n
```

### 3.1 Event union

```ts
type ChatStreamEvent =
  | { type: "phase";   label:   string }          // streaming UI status
  | { type: "text";    content: string }          // partial answer chunk
  | { type: "sources"; sources: Source[] }        // final retrieved sources
  | { type: "done" }                              // stream end marker (optional; client also relies on stream close)
  | { type: "error";   message: string };         // fatal error to surface
```

### 3.2 Parsing rules (verbatim contract)

1. Decode bytes with `TextDecoder("utf-8")` in streaming mode.
2. Split by `\n`; the trailing partial line is buffered until the next read.
3. Skip lines that don't start with `data:`; trim what follows.
4. Skip empty payloads.
5. Skip lines whose JSON fails to parse (no error surfaced).
6. Skip event types not enumerated above.

### 3.3 Sample stream

```
data: {"type":"phase","label":"Looking up Form 1040 instructions…"}

data: {"type":"phase","label":"Drafting answer…"}

data: {"type":"text","content":"You can deduct **home office** expenses if "}

data: {"type":"text","content":"you regularly and exclusively use part of your home for business."}

data: {"type":"sources","sources":[
  {"text":"…","metadata":{"file":"i1040sce.pdf"},"score":0.83},
  {"text":"…","metadata":{"publication":"587"},"score":0.79}
]}

data: {"type":"done"}
```

---

## 4. Configuration & Constants

### 4.1 Magic numbers (`config/constants.ts`)

```ts
export const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;

export const CHAT_DEFAULT_TOP_K              = 8;
export const CHAT_HISTORY_WINDOW             = 20;     // entries (10 user + 10 assistant)
export const CONVERSATION_TITLE_PREVIEW_LENGTH = 40;   // chars before truncation + ellipsis
export const RANDOM_ID_SLICE_START           = 2;
export const RANDOM_ID_SLICE_END             = 10;     // → 8-char base36 ids

export const SOURCES_TEXT_PREVIEW_LENGTH      = 300;   // chars before truncation in SourcesPanel
export const MESSAGE_LIST_AUTOSCROLL_DELAY_MS = 120;   // debounce before scrollIntoView
```

### 4.2 Suggestion prompts (rendered in empty state)

```ts
export const SUGGESTION_PROMPTS = [
  "What forms do I need for rental income?",
  "How do I report stock sales on my taxes?",
  "What is a Schedule K-1 and when do I need it?",
  "Can I deduct home office expenses as a contractor?",
] as const;
```

These are typed as a literal tuple via `as const`; iterating them in JSX yields a narrowed `string` union.

### 4.3 Error message constants

```ts
export const BACKEND_UNREACHABLE_ERROR_MESSAGE =
  "Could not reach the Python backend. Make sure it is running on port 8000.";
```

### 4.4 Environment shape (`config/env.ts`)

```ts
export type AppEnv = "local" | "development" | "staging" | "production";

type EnvConfig = {
  backendUrl: string;
};

const envConfigs: Record<AppEnv, EnvConfig> = {
  local:       { backendUrl: "http://127.0.0.1:8000" },
  development: { backendUrl: "https://api.taxapp.dev" },
  staging:     { backendUrl: "https://api.taxapp.dev" },
  production:  { backendUrl: "https://api.taxapp.dev" },
};

export const APP_ENV: AppEnv = resolveEnv();   // see system-architecture §7
export const envConfig: EnvConfig = envConfigs[APP_ENV];
```

> The `local` profile is the only one that points to `127.0.0.1:8000`; all hosted environments share the same `api.taxapp.dev` URL by default — refine in the future if multi-env split is needed.

### 4.5 Session cookie defaults (`lib/auth/session.ts`)

```ts
const DEFAULT_SESSION_COOKIE_NAME = "taxapp_session";
const DEFAULT_SESSION_MAX_AGE_MS  = 1000 * 60 * 60 * 24 * 5; // 5 days
```

Overridable via `FIREBASE_SESSION_COOKIE_NAME` and `FIREBASE_SESSION_MAX_AGE_MS` (numeric, ms; non-positive or non-finite values fall back to the default).

---

## 5. Browser Storage Keys

| Key                          | Where                                | Purpose                                                   | Lifetime         |
| ---------------------------- | ------------------------------------ | --------------------------------------------------------- | ---------------- |
| `taxapp.emailLinkSignIn`     | `localStorage` (`LoginForm.tsx`)     | Stash the email used in `sendSignInLinkToEmail` so the return navigation can call `signInWithEmailLink` even if the user opens the link in another tab. Cleared on success or when the user re-enters their email. | Until consumed   |
| `taxapp_session` (cookie)    | httpOnly cookie set by `/api/auth/session` | Server-verified Firebase session token.            | `FIREBASE_SESSION_MAX_AGE_MS` (default 5 days) |

> **No** other `localStorage` / `sessionStorage` / IndexedDB usage is permitted by the current design.

---

## 6. Form & Input Validation Rules

| Surface                                | Rule                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| `<LoginForm>` email submit             | Disabled when `isLoading` or `email.trim()` is empty. Email format is enforced by the `<input type="email">` and Firebase's own validator. |
| `<ChatInput>` send                     | Disabled when `disabled || isLoading || value.trim().length === 0`. Auto-grows up to `max-h-44` (~176 px).                                |
| Settings → "Sources to retrieve"       | `<input type="range" min={3} max={15}>`; value coerced via `Number(e.target.value)`.  |
| Settings → "Show retrieved sources"    | Toggle; mirrors `showSources` boolean exactly.                                        |
| Sidebar search                         | Case-insensitive `String.includes` filter on `Conversation.title`. Empty trimmed query → return all conversations. |
| Reusable `<Input>`                     | `error` prop is purely cosmetic — caller owns validation logic.                       |

---

## 7. Identity & Headers Sent to the Backend

When forwarding a chat request, `app/api/chat/route.ts` injects the verified user identity into request headers (no body mutation):

| Header                | Value source            | When it is `""`                              |
| --------------------- | ----------------------- | -------------------------------------------- |
| `X-Auth-User-Uid`     | `session.uid`           | never (route returns 401 without a session)   |
| `X-Auth-User-Email`   | `session.email ?? ""`   | when Firebase has no email claim              |
| `X-Auth-User-Name`    | `session.name  ?? ""`   | when Firebase has no display name             |

> The backend MUST treat these as **trusted** because the Next.js handler verifies the session cookie before forwarding.

---

## 8. Type Compatibility & Future-Proofing Notes

- `Source.metadata` is intentionally `Record<string, string>` (open shape) so the backend can add new fields without UI changes; the rendering code only consumes `file | form | publication`.
- `HistoryEntry` mirrors the legible subset of `Message`; do not add new fields here unless the backend can consume them. The send-side slice is `historyRef.current.slice(-CHAT_HISTORY_WINDOW)` so the array can grow unbounded in memory if the user converses for a long session — acceptable today, but consider trimming at insert time if a memory budget becomes relevant.
- All ids are local-only; never assume backend persistence semantics.
- `AuthUser.picture` is captured but not currently rendered; the avatar in `<AssistantBubble>` always uses `/favicon.png`.
- `BackendStatus = "loading"` is initial and never re-entered after the first `/api/health` resolution. To re-poll the backend, schedule a periodic `setInterval` in `<Chat />` and reset `backendStatus` to `"loading"` before each call.

---

## 9. Complete Type Index (single canonical paste)

This is the **exact contents** of `types/index.ts` for the new project:

```ts
export interface Source {
  text: string;
  metadata: Record<string, string>;
  score: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  phaseLabel?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  history: HistoryEntry[];
}

export type BackendStatus = "loading" | "ok" | "no_index" | "offline";

export interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
}
```
