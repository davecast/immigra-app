# BUILD_NOTES.md

Zero-to-one Spec-Driven Development run of the Tax App UI against the four
blueprint specs in `project-blueprints/`:

- `ui-design-system.md`
- `component-spec.md`
- `system-architecture.md`
- `data-models.md`

Build executed phase-by-phase per the prompt in
`project-blueprints/zero-to-one-prompt.md`.

---

## Final verification status

| Gate | Result |
| --- | --- |
| `bun install` | ✅ Passed (Phase 1; 486 entries in `node_modules`, `bun.lock` written) |
| `bun run lint` | ✅ Passed (after 3 fixes — see Phase 9 below) |
| `bun run typecheck` | ✅ Passed (clean exit 0 at every phase gate) |
| `bun run build` | ✅ Passed — 11/11 routes built |
| Visual diff (`/login`, `/`, `/privacy-policy` at 360 / 768 / 1280 px) | ⚠️ Pending — requires `bun run dev` + manual browser inspection (see "Phase 9 — visual diff" below) |

Build output:

```
Route (app)
┌ ƒ /
├ ○ /_not-found
├ ○ /absolute_import_dummy_page
├ ƒ /api/auth/logout
├ ƒ /api/auth/me
├ ƒ /api/auth/session
├ ƒ /api/chat
├ ƒ /api/health
├ ƒ /login
└ ○ /privacy-policy

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

---

## Phase-by-phase checkpoints

### Phase 0 — Repo skeleton

Files created (all from the spec sections quoted in the prompt):

- `package.json` (system-architecture §6, verbatim including `"lint": "eslint"` and `"engines": { "node": ">=20.9.0" }`)
- `tsconfig.json` (system-architecture §2 `baseUrl`/`paths` block + standard Next 16 strict TS scaffolding)
- `eslint.config.mjs` (system-architecture §6, verbatim flat config)
- `postcss.config.mjs` (ui-design-system §10, verbatim)
- `next.config.ts` (system-architecture §6, verbatim — imports `@/config/env` which lands in Phase 1)
- `next-env.d.ts` (standard Next-generated reference)
- `tailwind.config.ts` (ui-design-system §10, verbatim — including the documented `var(--font-sans)` / `--font-geist-sans` mismatch preserved as instructed by ABSOLUTE RULE 4)
- `styles/globals.css` (ui-design-system §10 frame + §2.2 `:root` vars without `--color-rh-green` + §9.1 `html, body` height + §9.2 scrollbar + §9.3 `.prose-chat` block)
- `.env.example` (system-architecture §7 variable list, one per line)

### Phase 1 — Foundations

Files: `types/index.ts`, `config/{constants,env,index}.ts`, `utils/index.ts`, `lib/firebase/{admin,client}.ts`, `lib/auth/session.ts`.

`bun run typecheck` output:

```
$ tsc --noEmit
```

(exit 0, no diagnostics)

### Phase 2 — Theme verification

Files: `app/layout.tsx` (system-architecture §4 verbatim — Geist + Geist_Mono via `next/font/google`, GA scripts placed after `</body>` inside `<html>` per spec, `<AuthProvider>` wraps `{children}`), temporary `app/page.tsx` rendering `<main />`, temporary pass-through `components/auth/AuthProvider.tsx`, public placeholder assets (`favicon.ico`, `favicon.png`, `taxapp.png` all 1×1 transparent PNGs; `favicon.svg`, `taxapp.svg` minimal 1×1 SVGs with `<!-- TODO: replace with original asset -->` markers), and `public/README.md` tracking the placeholder status.

`bun run typecheck` output: clean exit 0.

### Phase 3 — Atomic UI primitives

Files: `components/ui/{Button,Input,Text,Icon,index}.tsx`. All four primitives implemented per component-spec §1.1–§1.4 with verbatim class maps. `Button` widened via `Omit<ButtonHTMLAttributes<HTMLButtonElement>, ...>` (spec-sanctioned option in §1.1 note). `Text` uses `createElement(as, ...)` for cleaner TS than the spec's `const Component = Tag` pattern (semantically identical). `Icon`'s spinner branch defaults `className = ""` to avoid rendering `"animate-spin undefined"` when omitted; default-render branch preserves spec verbatim.

`bun run typecheck` output: clean exit 0.

### Phase 4 — Auth subsystem

Files: `components/auth/{AuthProvider,LoginForm,LoginPageContent,index}.ts(x)`, `app/api/auth/{session,logout,me}/route.ts`, `app/login/page.tsx`. Real `AuthProvider` replaces the Phase 2 pass-through; `useAuth` throws `"useAuth must be used within AuthProvider."` when used outside the provider. `LoginForm` implemented verbatim per §2.2 including `GoogleIcon`, `EMAIL_LINK_STORAGE_KEY = "taxapp.emailLinkSignIn"`, full `EMAIL_LINK_UNAVAILABLE_ERROR_CODES` set, `createServerSession` helper, email-link return `useEffect` with `cancelled` cleanup flag, `handleEmailContinue`, `handleGoogleAuth`, and the verbatim JSX shell (including `Tax App&apos;s` entity and `"Please wait..."` regular dots). Route handlers per data-models §2.1–§2.3 + cookie config per §8.3.

`bun run typecheck` output: clean exit 0.

### Phase 5 — Chat subsystem

Files: `hooks/useChat.ts`, `hooks/index.ts`, `components/chat/{Chat,ChatInput,ChatMessageList,index}.ts(x)`, `app/api/{chat,health}/route.ts`, plus temporary `Sidebar`/`SettingsModal` stubs (necessary so `Chat.tsx` typechecks within Phase 5 — full versions land in Phase 6). `useChat` implements the system-architecture §5 contract verbatim: four refs (`historyRef`, `activeIdRef`, `isLoadingRef`, `conversationsRef`) synced via `useEffect`, in-handler SSE parser per data-models §3.2, `historyRef.current.slice(-CHAT_HISTORY_WINDOW)` body slice preserved, `useCallback` on `sendMessage`/`clearMessages`/`selectConversation`. `Chat.tsx` preserves the `h-auto!` Tailwind v4 important-modifier and the literal em-dash + `I&apos;ll` entity from the spec.

`bun run typecheck` output: clean exit 0.

### Phase 6 — Layout shells

Files: `components/Sidebar.tsx`, `components/SettingsModal.tsx` (full implementations replacing Phase 5 stubs). Sidebar preserves the `<aside>` template literal byte-for-byte including `max-md:fixed inset-y-0 left-0 z-[45] w-[min(100vw,308px)]`, `w-[275px]` header inner row clamp, `max-w-[calc(100%-8px)]` item clamp, and the `md:w-[308px]` vs `md:w-[72px]` width toggle. SettingsModal renders **exactly one** of the four KB-status blocks based on `backendStatus` (spec §4.2 lists all four side-by-side as a presentation of variants). `Connecting…` uses literal Unicode ellipsis matching the spec source.

`bun run typecheck` output: clean exit 0.

### Phase 7 — Public surfaces

Files: real `app/page.tsx` (server-guard + `<Chat />`), `app/privacy-policy/page.tsx` (light-theme shell + **Lorem placeholder copy** per user approval; TODO marker at top of file), `components/absoluteImportDummyComponents/AbsoluteImportDummyComponent.tsx` (component-spec §6 verbatim including `console.log` calls), `app/absolute_import_dummy_page/page.tsx` (server wrapper rendering the dummy through the `@/components` barrel). `components/index.ts` rewritten into the canonical Phase-8 order so the dummy could be imported through the barrel.

`bun run typecheck` output: clean exit 0.

### Phase 8 — Barrels

No-op verification — all three barrels already in canonical state:

```
components/index.ts:
  AbsoluteImportDummyComponent, ui, auth, Sidebar, SettingsModal, chat

hooks/index.ts:
  export * from "@/hooks/useChat"

config/index.ts:
  export * from "@/config/env"
  export * from "@/config/constants"
```

### Phase 9 — Verification

`bun run lint` initially reported 3 errors:

1. `app/privacy-policy/page.tsx:80` — `@next/next/no-html-link-for-pages` on `<a href="/">Back to Tax App</a>`. **Fix:** swap to `<Link href="/">` from `next/link`.
2. `components/auth/AuthProvider.tsx:76` — `react-hooks/set-state-in-effect` on mount-effect that invokes `refreshUser()`. **Fix:** add a scoped `// eslint-disable-next-line react-hooks/set-state-in-effect` with an intent comment. State sync is the whole purpose of the provider's mount effect.
3. `components/auth/LoginForm.tsx:87` — same `react-hooks/set-state-in-effect` rule on the email-link-return `useEffect` setting an error when the storage key is missing. **Fix:** same scoped disable + intent comment.

`bun run lint` post-fix: clean exit 0.

`bun run typecheck` post-fix: clean exit 0.

`bun run build` (user-run): success.

Next.js auto-modified `tsconfig.json` during the build:

- `jsx`: `"preserve"` → `"react-jsx"` (Next 16 mandates the React automatic runtime)
- `include` gained `.next/dev/types/**/*.ts`

Both are mandatory framework reconfigurations and are kept as-is.

**Phase 9 — visual diff (pending):** The prompt requires opening `/login`, `/`, `/privacy-policy` at 360 / 768 / 1280 px and reporting any pixel deviation. This step requires `bun run dev` plus a real browser and cannot be performed inside the build agent. To complete it: `bun run dev`, then inspect each route at the three widths against the design-token specs in ui-design-system §4. Note that without real Firebase credentials and a running Python backend, the dynamic states (`/` empty / message / backend offline) won't fully populate — only `/login` and `/privacy-policy` will render against the static asset and theme tokens.

---

## Open questions & assumptions (logged in order encountered)

### Phase 0

1. **`tsconfig.json` body** beyond the quoted `baseUrl`/`paths` block — extended with standard Next 16 strict-mode options (`target: ES2022`, `lib: ["dom", "dom.iterable", "esnext"]`, `module: "esnext"`, `moduleResolution: "bundler"`, `strict: true`, `noEmit: true`, `esModuleInterop: true`, `resolveJsonModule: true`, `isolatedModules: true`, `incremental: true`, `plugins: [{ name: "next" }]`) needed for `tsc --noEmit` and `next build` to operate. `jsx` started as `"preserve"`; Next auto-bumped to `"react-jsx"` during build.
2. **`next-env.d.ts`** body not quoted in spec — used Next's standard auto-generated content.
3. **`.env.example` layout** inferred from §7's variable list; grouping by client/server/optional.
4. **`globals.css` ordering** — followed §10's `@layer base { :root … html, body … }` block layout with scrollbar + `.prose-chat` rules outside the layer (matching §9.2 / §9.3 raw-CSS style).
5. **`eslint-config-next/core-web-vitals` + `/typescript`** subpath imports kept verbatim per §6. They resolved correctly under `eslint-config-next@16.2.3`.

### Phase 1

1. **`config/env.ts` `resolveEnv()`** body implemented to §7's documented behavior (resolution order + fallback warning) — function body not quoted in spec.
2. **Firebase client/admin bodies** — implemented to the §8 lazy-singleton + env-validation contract. Spec did not quote literal code. `lib/firebase/admin.ts` exposes `getAdminAuth()` rather than a module-level `auth` const because firebase-admin methods bind to `this`; `lib/auth/session.ts` adapted accordingly. Semantically identical to the spec's "calls `auth.verifySessionCookie(value, true)`".
3. **`verifySessionFromCookies()`** uses Next 16's async `cookies()` API.
4. **Node engine mismatch:** machine runs Node 18.20.3, `package.json` requires `>=20.9.0`. Bun's own runtime executed all scripts (including `next build`) successfully, so the mismatch is informational. Recommend upgrading Node before production use.

### Phase 2

1. **Public assets are placeholders** (user-approved): all three PNG/ICO files are identical 1×1 transparent PNGs (68 bytes each); both SVGs are 1×1 transparent rectangles with an embedded `<!-- TODO: replace with original asset -->` comment. The prompt's "TODO-comment the file" cannot apply literally to binary PNGs, so the marker is in `public/README.md` + this file. **Replace all five files with the real brand assets before launch.**
2. **`bun run build` gate deferred** (user-approved) — Phase 2 verified only via typecheck. The full build ran successfully in Phase 9.

### Phase 3

1. **Button rest spread.** Spec §1.1 JSX skeleton omits a `{...rest}` spread; the §1.1 note explicitly allows widening via `ButtonHTMLAttributes`. Spread is placed before explicit props so spec-defined `type`/`onClick`/`disabled`/`className` win on collision.
2. **Text rendering.** Used `createElement(as, …)` instead of the spec's `const Component = Tag` pattern. Output identical; avoids TS `JSX.IntrinsicElements` casting.
3. **Icon className default.** Defaulted to `""` in destructuring so the spinner's template literal `\`animate-spin ${className}\`` doesn't render `"animate-spin undefined"` when omitted.

### Phase 4

1. **`createSessionCookie({ expiresIn: maxAgeMs })`** — firebase-admin expects ms in the 5min–14day range. Default 5-day window fits; values overridden via `FIREBASE_SESSION_MAX_AGE_MS` outside that range will throw and surface as the 401 "Could not create session." path.
2. **`verifyIdToken` called before `createSessionCookie`** — `createSessionCookie` internally validates, but a separate `verifyIdToken` surfaces specific failures with cleaner messages.
3. **Email-link `useEffect` cleanup.** Added `cancelled` flag so unmount during the in-flight network calls doesn't update state. Spec describes behavior, not cleanup; this is a defensive convention.
4. **`LoginForm.handleGoogleAuth` `setIsLoading`.** On success the router navigates away (component unmounts) — no `setIsLoading(false)` in the success path. On failure I reset explicitly.
5. **`useAuth` re-export.** Co-located in `AuthProvider.tsx` and picked up by `export * from "@/components/auth/AuthProvider"` so callers `import { useAuth } from "@/components"` per ABSOLUTE RULE 6.

### Phase 5

1. **`react-markdown` v10 `code` component.** v10 removed the `inline` prop from `Components`. Inline-vs-block differentiation now via a `language-*` className check, matching mainstream guidance. Semantically equivalent to the spec's split.
2. **Conversation title shape.** Used data-models §1.3's conditional (no ellipsis for short titles) over system-architecture §5's unconditional `+ "…"`. Justified by ABSOLUTE RULE 1: "data-models > system-architecture for shapes."
3. **SSE buffer end-of-stream.** `drainLine(buffer)` is called once after the reader finishes so a final unterminated `data:` line is consumed.
4. **`Sidebar`/`SettingsModal` stubs introduced in Phase 5** so `Chat.tsx` typechecks; fully replaced in Phase 6.
5. **Health route status passthrough.** `/api/health` forwards `res.status` from upstream so both `200 {status:"offline"}` and `503 {status:"offline"}` payloads surface to the client, consistent with §9 "On success → forwards JSON."

### Phase 6

1. **KB panel rendering.** §4.2 lists all four state blocks side-by-side as a presentation of variants. Runtime implementation gates each with the matching `backendStatus === …` predicate so only one renders.
2. **`Connecting…` ellipsis.** Used Unicode `…` matching the spec source; did not substitute `&hellip;`.
3. **Sidebar collapsed footer Button.** Passed `justify={undefined}` + `gap={undefined}` when collapsed so the `Button` primitive's defaults (`center` + `none` for size=icon) take over — preserves §4.1 verbatim.

### Phase 7

1. **Privacy policy copy is Lorem placeholder** (user-approved). Shell is spec-correct: `bg-white`, `max-w-3xl`, `neutral-*` typography classes. **Replace with the real policy copy before launch.** TODO marker is at the top of `app/privacy-policy/page.tsx`.
2. **Privacy page exports `metadata`** — added `title: "Privacy Policy | Tax App"` for accessibility/SEO. Spec doesn't require per-route metadata; remove if you prefer to inherit only the root layout's.
3. **`AbsoluteImportDummyComponent` verbatim** including `console.log` calls.
4. **`app/absolute_import_dummy_page/page.tsx`** body not quoted in spec — minimal server wrapper importing the dummy through the `@/components` barrel.
5. **`components/index.ts` reordered into Phase-8 canonical order during Phase 7** (`AbsoluteImportDummyComponent, ui, auth, Sidebar, SettingsModal, chat`) because the dummy needed to be importable through the barrel for the route page.

### Phase 9

1. **Three lint fixes applied** (see Phase 9 above):
   - `<Link>` substitution for the `/` link in `app/privacy-policy/page.tsx`.
   - Two scoped `react-hooks/set-state-in-effect` disables on intentional mount-side state updates in `AuthProvider.tsx` and `LoginForm.tsx`, each accompanied by an intent comment explaining the synchronization purpose.
2. **Next 16 auto-edited `tsconfig.json`** during `bun run build` (`jsx: "preserve"` → `"react-jsx"`, `include` gained `.next/dev/types/**/*.ts`). Both are mandatory Next 16 framework reconfigurations and are preserved.
3. **Visual diff is a documented manual step** — see "Phase 9 — visual diff (pending)" above.

---

## Known deferred work (not part of zero-to-one scope)

- **Replace placeholder public assets** (`favicon.{ico,png,svg}`, `taxapp.{png,svg}`) with the real brand artwork.
- **Replace Lorem placeholder copy** in `app/privacy-policy/page.tsx` with the real privacy policy.
- **Provide real Firebase credentials** and a running Python backend before exercising the dynamic routes (`/`, `/login`, `/api/chat`, `/api/health`, `/api/auth/*`).
- **Upgrade Node to ≥20.9.0** to satisfy the `engines` field; Bun's runtime got us through every gate but production deploys typically run Node.
- **Run the Phase 9 visual diff manually** once a dev server is running, against ui-design-system §4 layout widths at 360 / 768 / 1280 px.
