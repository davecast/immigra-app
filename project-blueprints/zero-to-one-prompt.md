# Zero-to-One Implementation Prompt

> Copy everything inside the fenced block below into a **new Cursor window** opened on an empty directory. Make sure the four blueprint files (`ui-design-system.md`, `component-spec.md`, `system-architecture.md`, `data-models.md`) are present in the new project's `project-blueprints/` folder before you send the prompt.

---

```
You are a Senior Fullstack Engineer + Lead UI/UX Architect.

Mission: Re-implement the Tax App UI from scratch using Spec-Driven Development (SDD). Treat the four blueprint files in /project-blueprints as the only source of truth. The end result MUST be visually indistinguishable from the original project and must pass `bun run lint`, `bun run typecheck`, and `bun run build`.

================================================================
ABSOLUTE RULES
================================================================
1. SPECS FIRST, CODE SECOND.
   - Before writing any file, READ all four specs in this order and quote the relevant section in your reasoning:
     a) project-blueprints/ui-design-system.md
     b) project-blueprints/component-spec.md
     c) project-blueprints/system-architecture.md
     d) project-blueprints/data-models.md
   - If two specs disagree, the more detailed/lower-level spec wins (component-spec > ui-design-system; data-models > system-architecture for shapes).
   - If you find ANY ambiguity, list it under "Open Questions" before coding and pick the most conservative interpretation. Never invent visuals.

2. STACK (lock these versions; do NOT upgrade or substitute):
   - Next.js 16.2.x (App Router) + React 19.2 + TypeScript 5.9 (strict)
   - Tailwind CSS v4.2 wired through @tailwindcss/postcss + a tailwind.config.ts via `@config "../tailwind.config.ts";`
   - Firebase Web SDK ^12 + firebase-admin ^13
   - react-markdown 10 + remark-gfm 4
   - Bun for installs/scripts (Node ≥ 20.9)

3. NO STATE LIBRARIES. React state + a single AuthContext only. Do not introduce Redux/Zustand/Jotai/SWR/Tanstack Query.

4. DESIGN TOKEN PURITY.
   - Use only the `rh-*` color tokens defined in tailwind.config.ts; never inline hex values except where the spec already does (Tailwind defaults like text-red-400, amber-400, black/60 — see ui-design-system §2.4).
   - Replicate the EXACT class strings from component-spec.md verbatim. Do NOT "simplify" multi-line template literals into utility hashes.
   - Preserve weird-looking but intentional bits: `rounded-[26px]`, `rounded-[24px]`, `max-w-[760px]`, `max-w-[calc(100%-8px)]`, `w-[min(100vw,308px)]`, `text-[0.85em]`, `text-[0.85rem]`, `border-l-3`, `h-auto!` (Tailwind v4 important-modifier syntax), `z-[45]`, etc.
   - Keep the documented "known font-family mismatch" (`var(--font-sans)` in tailwind.config but `--font-geist-sans` in layout) — DO NOT silently fix it.

5. CLIENT/SERVER BOUNDARIES.
   - Default to React Server Components.
   - Add `"use client"` ONLY where component-spec.md says so (AuthProvider, LoginForm, LoginPageContent, Chat, ChatInput, ChatMessageList, Sidebar, SettingsModal, AbsoluteImportDummyComponent, lib/firebase/client.ts).
   - Server-only modules (`lib/auth/session.ts`, `lib/firebase/admin.ts`) MUST start with `import "server-only";`.
   - ENV ACCESS RULE (see system-architecture §7.1): in any `"use client"` module, read `NEXT_PUBLIC_*` ONLY via literal `process.env.NEXT_PUBLIC_NAME` expressions — never `process.env[name]`, destructuring, or computed keys. Next.js cannot statically inline dynamic accesses, so they will be `undefined` in the browser bundle even when `.env.local` is set. A generic `requireEnv(name)` helper is allowed in server-only modules (`lib/firebase/admin.ts`, `lib/auth/session.ts`) only. In `lib/firebase/client.ts`, pass the literal lookup as a value: `requireClientEnv("NEXT_PUBLIC_FIREBASE_API_KEY", process.env.NEXT_PUBLIC_FIREBASE_API_KEY)`.

6. IMPORTS.
   - Path alias `@/*` from baseUrl `.` (see tsconfig.json snippet in system-architecture §6).
   - All imports from app code go through barrels: `@/components`, `@/hooks`, `@/config`, `@/types`. Never import from a file deeper than its barrel except inside its own folder.

7. CODE STYLE.
   - No comments that restate what the code does. Comments only for non-obvious intent.
   - No emojis in code, copy, or chat output unless the spec uses them (it does not).
   - Smart-quote / em-dash / hellip characters MUST match the spec exactly (e.g. `Ask a tax question…`, `Connecting&hellip;`, `I&apos;ll`).
   - Keep `useChat`'s in-handler `useCallback` wrappers exactly as specified (named callback variables passed into `useCallback` with the documented dependency arrays).

================================================================
EXECUTION PLAN (do this in order; finish each phase before the next)
================================================================
PHASE 0 — Repo skeleton
- Initialize package.json with EXACT dependency versions in system-architecture §6.
- Add tsconfig.json, eslint.config.mjs, postcss.config.mjs, next.config.ts, next-env.d.ts verbatim from system-architecture.
- Add tailwind.config.ts verbatim from ui-design-system §10.
- Add styles/globals.css verbatim from ui-design-system §2.2, §9.1–§9.3.
- Add .env.example verbatim from system-architecture §7.
- Stop and report your file list.

PHASE 1 — Foundations (NO components yet)
- Create types/index.ts verbatim from data-models §9.
- Create config/constants.ts and config/env.ts verbatim from system-architecture §10/§7 + data-models §4.
- Create config/index.ts (barrel).
- Create utils/index.ts verbatim from system-architecture §11.
- Create lib/firebase/admin.ts and lib/firebase/client.ts (server-only / use client respectively) per system-architecture §8.
- Create lib/auth/session.ts (server-only) per system-architecture §8.2.
- Stop. Run `bun run typecheck`. It must pass.

PHASE 2 — Theme verification
- Create app/layout.tsx verbatim from system-architecture §4 (Geist sans + mono via next/font/google, GA scripts, AuthProvider wrapper). The file must compile even though AuthProvider doesn't exist yet — add a TEMPORARY pass-through AuthProvider in components/auth/AuthProvider.tsx that returns `{children}` so the build is green; you'll fully implement it in Phase 3.
- Add public assets: favicon.ico, favicon.png, favicon.svg, taxapp.png, taxapp.svg. (If you do not have the original images, create 1×1 transparent PNG placeholders for now and TODO-comment the file with `// TODO: replace with original asset`.)
- Add a temporary `app/page.tsx` that renders an empty `<main>` so `bun run build` passes.

PHASE 3 — Atomic UI primitives (components/ui)
- Implement Button, Input, Text, Icon EXACTLY per component-spec §1.1–§1.4, including all class maps and the "M"-split SVG renderer + the special spinner branch.
- Add components/ui/index.ts barrel.
- Manually instantiate each variant/size on a scratch page to confirm visual parity.

PHASE 4 — Auth subsystem
- Implement components/auth/AuthProvider.tsx (real implementation per component-spec §2.1).
- Implement components/auth/LoginForm.tsx per §2.2 (verbatim JSX, GoogleIcon SVG, EMAIL_LINK_STORAGE_KEY = "taxapp.emailLinkSignIn", EMAIL_LINK_UNAVAILABLE_ERROR_CODES set).
- Implement components/auth/LoginPageContent.tsx per §2.3 with LoginLoadingScreen and LoginFallbackError sub-components.
- Add components/auth/index.ts barrel.
- Implement Route Handlers:
    app/api/auth/session/route.ts (POST)
    app/api/auth/logout/route.ts  (POST)
    app/api/auth/me/route.ts      (GET)
  per data-models §2.1–§2.3.
- Implement app/login/page.tsx server-side guard: `await verifySessionFromCookies()` → if session exists redirect("/"); else render <LoginPageContent />.

PHASE 5 — Chat subsystem
- Implement hooks/useChat.ts per system-architecture §5 (state machine + SSE parser + ChatStreamEvent vocabulary in data-models §3). Keep the verbatim history slicing `historyRef.current.slice(-CHAT_HISTORY_WINDOW)` and the in-handler callback pattern.
- Implement components/chat/ChatInput.tsx, components/chat/ChatMessageList.tsx (UserBubble + AssistantBubble + SourcesPanel + mdComponents map exactly per §3.3 of the component-spec), and components/chat/Chat.tsx per §3.1.
- Add components/chat/index.ts barrel.
- Implement Route Handlers:
    app/api/chat/route.ts   per data-models §2.5 (forward X-Auth-User-* headers, stream SSE)
    app/api/health/route.ts per data-models §2.4 (proxy + 503 fallback)

PHASE 6 — Layout shells
- Implement components/Sidebar.tsx per component-spec §4.1 (preserve the wrapping <aside> template literal byte-for-byte; preserve the `w-[275px]` header inner row clamp and the `max-w-[calc(100%-8px)]` item clamp).
- Implement components/SettingsModal.tsx per §4.2 (toggle, range slider 3–15, KB status panel for all four backendStatus states, Clear conversation button).

PHASE 7 — Public surfaces
- Replace the temporary app/page.tsx with the real one (server-guard + <Chat />).
- Implement app/privacy-policy/page.tsx EXACTLY per its source (white background, max-w-3xl content column, neutral-* tailwind classes — this page intentionally departs from the dark theme).
- Implement app/absolute_import_dummy_page/page.tsx + components/absoluteImportDummyComponents/AbsoluteImportDummyComponent.tsx per component-spec §6.

PHASE 8 — Barrel + final wire-up
- Create components/index.ts re-exporting in this exact order:
    AbsoluteImportDummyComponent, ui, auth, Sidebar, SettingsModal, chat
- Create hooks/index.ts re-exporting useChat.
- Create config/index.ts re-exporting env + constants.

PHASE 9 — Verification (MUST all pass before declaring done)
- `bun install`
- `bun run lint`
- `bun run typecheck`
- `bun run build`
- Client env-var smoke check: open `/login` in the browser. DevTools console must be free of any `Missing required environment variable "NEXT_PUBLIC_FIREBASE_*"` errors. If one appears even though the variable is set in `.env.local`, INVARIANT §5 was violated — `lib/firebase/client.ts` is using dynamic `process.env[name]` access instead of a literal `process.env.NEXT_PUBLIC_NAME` reference. Fix per system-architecture §7.1 and rebuild.
- Visual diff: open `/login` (logged out), `/` (logged in empty state), `/` (logged in with one user/assistant exchange), and `/privacy-policy`. Check at 360 px, 768 px, and 1280 px widths against ui-design-system §4 layout widths. Report any pixel deviation.

================================================================
DELIVERABLES
================================================================
- Working repo identical in look and behavior to the spec.
- A `BUILD_NOTES.md` at the repo root listing:
    - Phase-by-phase checkpoints you ran (with command output snippets)
    - Any "Open Questions" or assumptions you had to make
    - Confirmation that lint/typecheck/build all passed
- Do NOT add features, refactors, or improvements that are not in the specs.
- If a desired behavior is missing from the specs, STOP and ask before coding.

Begin with PHASE 0 now. Quote the relevant blueprint sections you are about to follow before each phase.
```

---

## How to use this prompt

1. In your **new directory**, create the folder `project-blueprints/` and copy these four files into it:
   - `ui-design-system.md`
   - `component-spec.md`
   - `system-architecture.md`
   - `data-models.md`
2. Open that directory in a fresh Cursor window.
3. Open a new chat with your strongest model (Claude Opus / Sonnet — Thinking on; or GPT-5.x).
4. Paste the entire fenced block above as your first message.
5. Approve each phase before letting the agent move on; if anything drifts from the specs, paste the offending diff back with "this contradicts component-spec.md §X.Y — fix verbatim."
