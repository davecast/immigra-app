# Component Specification — Tax App

> **Spec Version:** 1.0
> **Companion docs:** `ui-design-system.md`, `system-architecture.md`, `data-models.md`
> **Conventions:** All components are React 19 functional components written in TypeScript. Anything that touches client state, refs, browser APIs, or React context is marked `"use client"`. Everything else is a server component by default.

This document is a **complete catalog of every UI component** in the project. Every component is documented with: file path · purpose · `"use client"` flag · TypeScript prop interface · JSX skeleton · the **exact** Tailwind class strings used · all interactive states (hover, focus, active, disabled, loading, error). Re-implementations MUST match these specs verbatim.

---

## Table of Contents

1. [Atomic UI primitives (`/components/ui`)](#1-atomic-ui-primitives)
   1. [`Button`](#11-button)
   2. [`Input`](#12-input)
   3. [`Text`](#13-text)
   4. [`Icon`](#14-icon)
2. [Auth components (`/components/auth`)](#2-auth-components)
   1. [`AuthProvider` + `useAuth`](#21-authprovider--useauth)
   2. [`LoginForm`](#22-loginform)
   3. [`LoginPageContent`](#23-loginpagecontent)
3. [Chat components (`/components/chat`)](#3-chat-components)
   1. [`Chat` (page shell)](#31-chat)
   2. [`ChatInput`](#32-chatinput)
   3. [`ChatMessageList`](#33-chatmessagelist)
4. [Layout / shell components](#4-layout--shell-components)
   1. [`Sidebar`](#41-sidebar)
   2. [`SettingsModal`](#42-settingsmodal)
5. [Index & barrel re-exports](#5-index--barrel-re-exports)
6. [Reference component: `AbsoluteImportDummyComponent`](#6-reference-component)

---

## 1. Atomic UI Primitives

Located in `/components/ui`, exported through `/components/ui/index.ts` and re-exported from `/components/index.ts`.

### 1.1 `Button`

**File:** `components/ui/Button.tsx` · **Server component** (no `"use client"`).

#### TypeScript Interface

```ts
type Variant = "default" | "secondary" | "outline" | "ghost";
type Size    = "small"   | "medium"    | "large"   | "icon";
type Justify = "start"   | "center"    | "end";
type Gap     = "none"    | "sm"        | "md";

interface ButtonProps {
  children:  ReactNode;
  variant?:  Variant;     // default: "secondary"
  size?:     Size;        // default: "medium"
  justify?:  Justify;     // default: "center"
  gap?:      Gap;         // default: "none" if size==="icon", else "sm"
  fullWidth?: boolean;    // default: false
  disabled?: boolean;     // default: false
  type?:     "button" | "submit" | "reset"; // default: "button"
  onClick?:  () => void | Promise<void> | undefined;
  className?: string;     // appended last; can override
}
```

#### Variant class map

```ts
const variantClasses: Record<Variant, string> = {
  default:   "bg-rh-lime text-rh-dark hover:opacity-90",
  secondary: "bg-rh-surface-2 border border-rh-border text-rh-warm-white hover:bg-rh-border",
  outline:   "border border-rh-border text-rh-warm-white bg-transparent hover:bg-rh-surface-2",
  ghost:     "text-rh-warm-gray hover:text-rh-white hover:bg-rh-surface-2",
};
```

#### Size class map

```ts
const sizeClasses: Record<Size, string> = {
  small:  "h-8  min-h-8  px-3 text-xs  rounded-md",
  medium: "h-10 min-h-10 px-4 text-sm  rounded-lg",
  large:  "h-12 min-h-12 px-6 text-base rounded-xl",
  icon:   "h-10 w-10 min-h-10 min-w-10 shrink-0 p-0 text-sm rounded-lg",
};
```

#### Justify / gap maps

```ts
const justifyClasses: Record<Justify, string> = {
  start: "justify-start", center: "justify-center", end: "justify-end",
};
const gapClasses: Record<Gap, string> = {
  none: "gap-0", sm: "gap-2", md: "gap-3",
};
```

#### Base class string (always applied)

```
inline-flex items-center font-medium transition-colors
disabled:opacity-50 disabled:cursor-not-allowed
```

#### JSX skeleton

```tsx
<button
  type={type}
  onClick={onClick}
  disabled={disabled}
  className={[
    "inline-flex items-center font-medium transition-colors",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    justifyClasses[resolvedJustify],
    gapClasses[resolvedGap],
    fullWidth ? "w-full" : "",
    className,
  ].filter(Boolean).join(" ")}
>
  {children}
</button>
```

#### States

| State    | Behavior                                                            |
| -------- | ------------------------------------------------------------------- |
| Default  | Variant base styles                                                 |
| Hover    | `default → opacity-90` · `secondary → bg-rh-border` · `outline → bg-rh-surface-2` · `ghost → text-rh-white bg-rh-surface-2` |
| Focus    | Browser default (no custom ring on Button)                          |
| Active   | None (no extra class)                                               |
| Disabled | `opacity-50 cursor-not-allowed` regardless of variant               |
| Loading  | Caller wraps `<Icon name="spinner" />` as child                     |

> **Notes:**
> - `aria-label` is **not** part of the interface. Callers spread it via `className`/wrapper or rely on the build-time fallback (the project routinely passes `aria-label` even though the prop list omits it; TypeScript permits the extra prop because the underlying `<button>` accepts it). For strict typing, **add an optional `aria-label` if recreating**, or accept HTML props via `ButtonHTMLAttributes`.

---

### 1.2 `Input`

**File:** `components/ui/Input.tsx` · **Server component**.

#### TypeScript Interface

```ts
type Size = "small" | "medium" | "large";

interface InputProps {
  value: string;
  onChange: (value: string) => void;  // returns the raw string, NOT the event
  size?: Size;          // default: "medium"
  label?: string;
  error?: string;
  placeholder?: string;
  autoFocus?: boolean;  // default: false
  type?: string;        // default: "text"
  disabled?: boolean;   // default: false
  className?: string;
}
```

#### Size class map

```ts
const sizeClasses: Record<Size, string> = {
  small:  "h-8  px-3 text-xs",
  medium: "h-10 px-3 text-sm",
  large:  "h-12 px-4 text-base",
};
```

#### JSX skeleton

```tsx
<div className="flex flex-col gap-1">
  {label && (
    <label className="text-sm font-medium text-rh-warm-white">{label}</label>
  )}
  <input
    type={type}
    value={value}
    autoFocus={autoFocus}
    placeholder={placeholder}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    className={[
      "w-full bg-rh-surface-2 border rounded-[26px] text-rh-white",
      "placeholder-rh-cool-gray",
      "focus:outline-none focus:ring-2 focus:ring-rh-lime focus:border-transparent",
      "disabled:opacity-50 disabled:cursor-not-allowed",
      "transition",
      error ? "border-red-500" : "border-rh-border",
      sizeClasses[size],
      className,
    ].filter(Boolean).join(" ")}
  />
  {error && <span className="text-xs text-red-400">{error}</span>}
</div>
```

#### States

| State     | Class change                                          |
| --------- | ----------------------------------------------------- |
| Default   | `border-rh-border`                                    |
| Focus     | `focus:ring-2 focus:ring-rh-lime focus:border-transparent` |
| Error     | `border-red-500` + `<span className="text-xs text-red-400">{error}</span>` below |
| Disabled  | `disabled:opacity-50 disabled:cursor-not-allowed`     |

> **Pill shape:** `rounded-[26px]` is intentional and distinct from the standard `rounded-lg`; preserve it.

---

### 1.3 `Text`

**File:** `components/ui/Text.tsx` · **Server component**. Polymorphic text wrapper.

#### TypeScript Interface

```ts
type As     = "p" | "span" | "h1" | "h2" | "h3" | "h4" | "label" | "div";
type Size   = "xs" | "sm" | "base" | "lg" | "xl" | "2xl";
type Weight = "normal" | "medium" | "semibold" | "bold";
type Color  = "default" | "muted" | "faint" | "accent" | "white";

interface TextProps {
  children: ReactNode;
  as?:     As;     // default: "p"
  size?:   Size;   // default: "sm"
  weight?: Weight; // default: "normal"
  color?:  Color;  // default: "default"
  className?: string;
}
```

#### Class maps

```ts
const sizeClasses:   Record<Size,   string> = {
  "xs": "text-xs", "sm": "text-sm", "base": "text-base",
  "lg": "text-lg", "xl": "text-xl", "2xl": "text-2xl",
};
const weightClasses: Record<Weight, string> = {
  normal: "font-normal", medium: "font-medium",
  semibold: "font-semibold", bold: "font-bold",
};
const colorClasses:  Record<Color,  string> = {
  default: "text-rh-warm-white",
  muted:   "text-rh-warm-gray",
  faint:   "text-rh-cool-gray",
  accent:  "text-rh-lime",
  white:   "text-rh-white",
};
```

#### JSX skeleton

```tsx
const Component = Tag; // resolves to the tag name
<Component className={[sizeClasses[size], weightClasses[weight], colorClasses[color], className].filter(Boolean).join(" ")}>
  {children}
</Component>
```

> **Note:** `Text` does **not** include `transition-colors`; combine with parent classes for hover effects.

---

### 1.4 `Icon`

**File:** `components/ui/Icon.tsx` · **Server component**. Inline SVG renderer.

#### TypeScript Interface

```ts
type IconName =
  | "menu" | "search" | "gear" | "close" | "send"
  | "chevron-right" | "chat" | "check" | "spinner";

type Size = "sm" | "md" | "lg";

interface IconProps {
  name: IconName;
  size?: Size;       // default: "md"
  className?: string;
}
```

#### Size table

```ts
const sizePx: Record<Size, number> = { sm: 16, md: 20, lg: 24 };
```

#### Path data (verbatim — `viewBox="0 0 24 24"`, all monochromatic, `stroke="currentColor"`, `fill="none"`)

```ts
const paths: Record<IconName, { strokeWidth?: number; path: string }> = {
  menu:           { strokeWidth: 2,    path: "M4 6h16M4 12h16M4 18h16" },
  search:         { strokeWidth: 2,    path: "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" },
  gear:           { strokeWidth: 1.75, path: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  close:          { strokeWidth: 2,    path: "M6 18L18 6M6 6l12 12" },
  send:           { strokeWidth: 2,    path: "M5 12h14M12 5l7 7-7 7" },
  "chevron-right":{ strokeWidth: 2,    path: "M9 5l7 7-7 7" },
  chat:           { strokeWidth: 1.5,  path: "M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5l-3 3v-3z" },
  check:          { strokeWidth: 2.5,  path: "M5 13l4 4L19 7" },
  spinner:        { strokeWidth: 4,    path: "__spinner__" }, // sentinel — special render
};
```

#### Render rules

- Default render wraps path data in:

  ```tsx
  <svg width={px} height={px} viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth={icon.strokeWidth ?? 2}
       strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {icon.path.trim().split(" M").map((seg, i) => (
      <path key={i} d={i === 0 ? seg : `M${seg}`} />
    ))}
  </svg>
  ```

  > Splitting on `" M"` is how multi-subpath strings (gear, chat) are decomposed into multiple `<path>` elements.

- **`name === "spinner"`** renders a custom shape:

  ```tsx
  <svg width={px} height={px} viewBox="0 0 24 24" fill="none"
       className={`animate-spin ${className}`} aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path   className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
  ```

---

## 2. Auth Components

Located in `/components/auth`. Re-exported via `/components/auth/index.ts` and `/components/index.ts`.

### 2.1 `AuthProvider` + `useAuth`

**File:** `components/auth/AuthProvider.tsx` · `"use client"`. Wraps the entire `<body>` in `app/layout.tsx`.

#### Types

```ts
type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  refreshUser: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
};

type MeApiResponse = {
  authenticated?: boolean;
  user?: AuthUser; // see data-models.md
};
```

#### Behavior

- On mount → `fetchAuthenticatedUser()` calls `GET /api/auth/me` (`credentials: "include"`, `cache: "no-store"`). 401 → `null` user. Other non-OK → throws `"Could not verify your session."`.
- `refreshUser()` re-runs the same fetch and updates `user` / `error` / `isLoading`.
- `signOut()` POSTs `/api/auth/logout` (`credentials: "include"`), then sets `user = null`, `error = null`.
- `useAuth()` throws `"useAuth must be used within AuthProvider."` when called outside the provider.

#### JSX

```tsx
<AuthContext.Provider value={value}>{children}</AuthContext.Provider>
```

No own visible UI.

---

### 2.2 `LoginForm`

**File:** `components/auth/LoginForm.tsx` · `"use client"`. Renders the full-page login experience (its own `<main>` element).

#### Props

`LoginForm` takes **no props**.

#### State

```ts
const [email, setEmail]         = useState("");
const [isLoading, setIsLoading] = useState(false);
const [error, setError]         = useState<string | null>(null);
const [notice, setNotice]       = useState<string | null>(null);
```

#### External constants

```ts
const EMAIL_LINK_STORAGE_KEY = "taxapp.emailLinkSignIn";
const EMAIL_LINK_UNAVAILABLE_ERROR_CODES = new Set([
  "auth/operation-not-allowed",
  "auth/unauthorized-continue-uri",
  "auth/invalid-continue-uri",
  "auth/missing-continue-uri",
]);
```

#### Behavior

1. **`useEffect` (email-link completion)** — on mount, if `isSignInWithEmailLink(auth, location.href)`:
   - Reads `localStorage[EMAIL_LINK_STORAGE_KEY]`.
   - If absent → error: `"For security, re-enter your email and press Continue with email."`
   - If present → calls `signInWithEmailLink`, deletes the storage key, fetches a fresh `idToken` (force refresh `true`) and posts to `/api/auth/session` via `createServerSession`, then `router.replace("/")` + `router.refresh()`.
2. **`handleEmailContinue(submit)`** — sends a sign-in link via `sendSignInLinkToEmail` with `actionCodeSettings = { url: ${location.origin}/login, handleCodeInApp: true }`. On success: stash email in localStorage, set notice `"We sent you a secure sign-in link. Check your inbox to continue."`. Maps known Firebase error codes to friendly fallback `"Email-link sign in is unavailable right now. Please use Google to continue."`
3. **`handleGoogleAuth()`** — `signInWithPopup(auth, googleAuthProvider)`, force-refresh ID token, call `createServerSession`.

`createServerSession(idToken)` posts to `API_ROUTES.authSession` with `Content-Type: application/json` and `credentials: "include"`; throws on non-OK using server-supplied `error` message.

#### JSX skeleton (verbatim layout)

```tsx
<main className="min-h-screen bg-rh-dark px-4 py-10 text-rh-white">
  <div className="mx-auto flex min-h-[80vh] w-full max-w-5xl items-center justify-center">
    <section className="flex w-full max-w-xl flex-col items-center text-center">
      <Image src="/taxapp.png" alt="Tax App" width={240} height={68}
             className="h-12 w-auto object-contain" priority />

      <h1 className="mt-8 text-4xl font-semibold tracking-tight text-rh-white sm:text-5xl">
        Think tax smart, file faster.
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-rh-cool-gray sm:text-base">
        Brainstorm tax scenarios in chat and move from insight to client-ready answers with Tax App.
      </p>

      <div className="mt-8 w-full max-w-md rounded-2xl border border-rh-border bg-rh-surface p-6 shadow-xl">
        <Button type="button" variant="outline" fullWidth disabled={isLoading} onClick={handleGoogleAuth}>
          <GoogleIcon />
          Continue with Google
        </Button>

        <div className="my-4 flex items-center gap-3 text-xs text-rh-cool-gray">
          <div className="h-px flex-1 bg-rh-border" />
          <span>or</span>
          <div className="h-px flex-1 bg-rh-border" />
        </div>

        <form onSubmit={handleEmailContinue} className="space-y-3">
          <Input value={email} onChange={setEmail} type="email"
                 placeholder="Enter your email address" disabled={isLoading} />

          {notice && <p className="text-sm text-rh-cool-gray">{notice}</p>}
          {error  && <p className="text-sm text-red-400">{error}</p>}

          <Button type="submit" variant="default" fullWidth
                  disabled={isLoading || !email.trim()}>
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
```

#### `<GoogleIcon />`

Inline SVG inside the same file. Brand-coloured Google "G":

```tsx
<svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
  <path fill="#4285F4" d="M21.805 10.023H12v3.955h5.618c-.242 1.272-.967 2.35-2.053 3.074v2.551h3.318c1.945-1.79 3.062-4.432 3.062-7.573 0-.67-.06-1.314-.14-1.997z" />
  <path fill="#34A853" d="M12 22c2.78 0 5.113-.92 6.816-2.497l-3.318-2.551c-.922.618-2.102.983-3.498.983-2.688 0-4.964-1.815-5.779-4.255H2.797v2.674A10 10 0 0 0 12 22z" />
  <path fill="#FBBC05" d="M6.221 13.68A6 6 0 0 1 5.9 12c0-.585.102-1.151.321-1.68V7.646H2.797A10 10 0 0 0 2 12c0 1.61.383 3.131 1.076 4.354z" />
  <path fill="#EA4335" d="M12 6.065c1.514 0 2.874.52 3.943 1.542l2.958-2.959C17.109 2.976 14.777 2 12 2A10 10 0 0 0 2.797 7.646l3.424 2.674C7.036 7.88 9.312 6.065 12 6.065z" />
</svg>
```

---

### 2.3 `LoginPageContent`

**File:** `components/auth/LoginPageContent.tsx` · `"use client"`. Switchboard rendered by `app/login/page.tsx` after the server confirms there's no session.

#### Behavior

- Reads `useAuth()`.
- If `user` becomes truthy → `router.replace("/")` + `router.refresh()`.
- States:
  | Condition                                  | Render                                                                 |
  | ------------------------------------------ | ---------------------------------------------------------------------- |
  | `isLoading`                                | `<LoginLoadingScreen />`                                               |
  | `error && error !== dismissedError`        | `<LoginFallbackError message={error} onTryAgain={() => setDismissedError(error)} />` |
  | `user`                                     | `<LoginLoadingScreen />` (transient until redirect resolves)           |
  | otherwise                                  | `<LoginForm />`                                                        |

#### `LoginLoadingScreen`

```tsx
<main className="min-h-screen bg-rh-dark px-4 py-10 text-rh-white">
  <div className="mx-auto flex min-h-[80vh] w-full max-w-5xl items-center justify-center">
    <span className="h-10 w-10 rounded-full border-2 border-rh-lime border-t-transparent animate-spin" />
  </div>
</main>
```

#### `LoginFallbackError`

```tsx
<main className="min-h-screen bg-rh-dark px-4 py-10 text-rh-white">
  <div className="mx-auto flex min-h-[80vh] w-full max-w-5xl items-center justify-center">
    <div className="w-full max-w-md rounded-2xl border border-red-700/60 bg-rh-surface p-6 shadow-xl">
      <h1 className="text-2xl font-semibold text-rh-white">Session check failed</h1>
      <p className="mt-2 text-sm text-red-300">{message}</p>
      <Button type="button" variant="default" className="mt-4" onClick={onTryAgain}>
        Try again
      </Button>
    </div>
  </div>
</main>
```

---

## 3. Chat Components

Located in `/components/chat`. Re-exported via barrel files.

### 3.1 `Chat`

**File:** `components/chat/Chat.tsx` · `"use client"`. The authenticated app shell (rendered at `app/page.tsx`).

#### State

```ts
const { user, isLoading: isAuthLoading, signOut, refreshUser } = useAuth();
const [showSources, setShowSources]       = useState(true);
const [topK, setTopK]                     = useState(CHAT_DEFAULT_TOP_K); // 8
const [backendStatus, setBackendStatus]   = useState<BackendStatus>("loading");
const [docCount, setDocCount]             = useState<number | null>(null);
const [sidebarOpen, setSidebarOpen]       = useState(() => !isMobile());
const [settingsOpen, setSettingsOpen]     = useState(false);

const {
  messages, isLoading, error, sendMessage, clearMessages,
  conversations, activeConversationId, selectConversation,
} = useChat({ topK });
```

#### Side effects

1. **Auth refresh:** if `!isAuthLoading && !user` → call `void refreshUser()`.
2. **Backend health check** (mount-only):
   - `fetch(API_ROUTES.health)` → if `status === HTTP_STATUS_SERVICE_UNAVAILABLE (503)` or `data.status === "offline"` → `"offline"`.
   - If `data.status === "no_index"` → `"no_index"` and `docCount = 0`.
   - Else → `"ok"` and `docCount = data.doc_count ?? 0`.
   - Throw → `"offline"`.
3. **`disabledReason`** computed from `backendStatus`:
   - `"offline"` → `"Backend is offline"`
   - `"no_index"` → `"Knowledge base not indexed."`
4. `chatDisabled = isAuthLoading`.
5. `userLabel = user?.email || user?.name || "Signed in"`.
6. `handleSignOut()` → `await signOut(); router.replace("/login"); router.refresh();`.

#### Layout (verbatim)

```tsx
<div className="flex h-screen bg-rh-dark text-rh-white overflow-hidden">
  <Sidebar
    isOpen={sidebarOpen}
    onToggle={() => setSidebarOpen(v => !v)}
    conversations={conversations}
    activeConversationId={activeConversationId}
    onSelectConversation={(id) => {
      selectConversation(id);
      if (isMobile()) setSidebarOpen(false);
    }}
    onSettingsOpen={() => {
      setSettingsOpen(true);
      if (isMobile()) setSidebarOpen(false);
    }}
  />

  {sidebarOpen && (
    <div className="fixed inset-0 z-30 bg-black/50 md:hidden"
         aria-hidden onClick={() => setSidebarOpen(false)} />
  )}

  {settingsOpen && (
    <SettingsModal
      showSources={showSources} onShowSourcesChange={setShowSources}
      topK={topK} onTopKChange={setTopK}
      onClear={clearMessages}
      docCount={docCount} backendStatus={backendStatus}
      onClose={() => setSettingsOpen(false)}
    />
  )}

  <main className="flex flex-col flex-1 overflow-hidden min-w-0 w-full bg-rh-dark">
    <header className="shrink-0 bg-rh-dark px-4 py-4 flex items-center gap-3">
      <Button type="button" variant="ghost" size="icon"
              className="md:hidden shrink-0" aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}>
        <Icon name="menu" size="md" />
      </Button>

      <Image src="/taxapp.png" alt="Taxapp" width={200} height={56}
             className="h-9 w-auto max-w-[min(200px,45vw)] rounded-sm object-contain object-left shrink-0"
             priority />

      <div className="ml-auto flex items-center gap-2">
        <span className="max-w-[180px] truncate text-xs text-rh-cool-gray">{userLabel}</span>
        <Button type="button" variant="ghost" size="small"
                disabled={isAuthLoading} onClick={handleSignOut}>
          Sign out
        </Button>
      </div>
    </header>

    {error && (
      <div className="shrink-0 bg-red-900/40 border-b border-red-800/60 px-4 py-2 text-sm text-red-300">
        <span>{error}</span>
      </div>
    )}

    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto w-full">
        <div className={`w-full max-w-[760px] mx-auto ${isEmpty ? "min-h-full flex flex-col justify-center px-4 pb-8" : ""}`}>
          {isEmpty ? (
            <div className="flex flex-col items-center text-center w-full">
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-rh-white mb-3 tracking-tight">
                Welcome to taxapp
              </h1>
              <p className="text-rh-warm-gray text-sm max-w-md leading-relaxed mb-8">
                Ask any US tax question. I&apos;ll answer based strictly on IRS forms,
                publications, and curated tax scenarios — no guessing.
              </p>

              <ChatInput variant="embedded" onSend={sendMessage}
                         isLoading={isLoading} disabled={inputDisabled || chatDisabled}
                         disabledReason={chatDisabled ? "Please sign in to continue." : disabledReason} />

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {SUGGESTION_PROMPTS.map((text) => (
                  <Button key={text} type="button" variant="outline" size="small"
                          disabled={inputDisabled || isLoading || chatDisabled}
                          className="h-auto! min-h-0 py-2.5 px-3 text-left font-normal whitespace-normal"
                          onClick={() => sendMessage(text)}>
                    {text}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <ChatMessageList messages={messages} isLoading={isLoading} showSources={showSources} />
          )}
        </div>
      </div>

      {!isEmpty && (
        <div className="w-full max-w-[760px] mx-auto shrink-0">
          <ChatInput variant="footer" onSend={sendMessage}
                     isLoading={isLoading} disabled={inputDisabled || chatDisabled}
                     disabledReason={chatDisabled ? "Please sign in to continue." : disabledReason} />
        </div>
      )}
    </div>
  </main>
</div>
```

> **Important:** `inputDisabled = backendStatus === "offline" || backendStatus === "no_index"`. The chat input is also disabled during `isAuthLoading`.

> **Important:** `h-auto!` is the Tailwind v4 important-modifier syntax for `!important`. Preserve it.

---

### 3.2 `ChatInput`

**File:** `components/chat/ChatInput.tsx` · `"use client"`.

#### TypeScript Interface

```ts
interface ChatInputProps {
  onSend: (text: string) => void;
  isLoading: boolean;
  disabled: boolean;
  disabledReason?: string;
  /** "footer": full-width bar at bottom; "embedded": centered, no top border (empty state). */
  variant?: "footer" | "embedded"; // default: "footer"
}
```

#### State

```ts
const [value, setValue] = useState("");
const textareaRef       = useRef<HTMLTextAreaElement>(null);
```

#### Handlers

- `handleSubmit()` — send if `value.trim() && !isLoading && !disabled`. Resets `value` and the textarea height.
- `handleKeyDown(e)` — `Enter` (no Shift) submits; preserves Shift+Enter for newline.
- `handleInput()` — auto-grows textarea: `el.style.height = "auto"; el.style.height = ${Math.min(el.scrollHeight, 180)}px;`.
- `isBlocked = disabled || isLoading`. `canSend = !isBlocked && value.trim().length > 0`.

#### Outer container

```ts
const outerClass =
  variant === "embedded"
    ? "shrink-0 w-full px-0 py-2 bg-transparent"
    : "shrink-0 bg-rh-dark px-4 py-4";
```

#### JSX

```tsx
<div className={outerClass}>
  {disabledReason && (
    <p className="text-xs text-amber-400 mb-2 text-center">{disabledReason}</p>
  )}

  <div
    className={`flex items-center gap-2 bg-rh-surface-2 border rounded-[26px] px-4 py-2 transition-colors ${
      isBlocked ? "border-rh-border opacity-60"
                : "border-rh-border focus-within:border-rh-lime"
    }`}
  >
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onInput={handleInput}
      placeholder="Ask a tax question…"
      disabled={isBlocked}
      rows={1}
      className="flex-1 bg-transparent resize-none text-sm text-rh-white
                 placeholder-rh-cool-gray focus:outline-none leading-relaxed
                 max-h-44 disabled:cursor-not-allowed"
    />

    <button
      onClick={handleSubmit}
      disabled={!canSend}
      className={`shrink-0 mb-0.5 h-8 w-8 rounded-full flex items-center justify-center
                  transition-colors disabled:cursor-not-allowed ${
        canSend ? "bg-rh-lime text-rh-dark hover:opacity-90"
                : "bg-rh-border text-rh-cool-gray opacity-50"
      }`}
      aria-label="Send"
    >
      {isLoading ? <Icon name="spinner" size="sm" /> : <Icon name="send" size="sm" />}
    </button>
  </div>

  <p className={`text-xs text-rh-cool-gray mt-2 ${variant === "embedded" ? "text-center opacity-80" : "text-center"}`}>
    Press <kbd className="bg-rh-surface-2 border border-rh-border rounded px-1">Enter</kbd> to send ·{" "}
    <kbd className="bg-rh-surface-2 border border-rh-border rounded px-1">Shift + Enter</kbd> for new line
  </p>
</div>
```

#### States

| State          | Visual                                                                  |
| -------------- | ----------------------------------------------------------------------- |
| Idle, empty    | Pill `border-rh-border`, send button `bg-rh-border opacity-50`           |
| Idle, has text | Pill `focus-within:border-rh-lime`, send button `bg-rh-lime text-rh-dark` |
| `isLoading`    | `opacity-60`, `<Icon name="spinner" />` inside send button              |
| `disabled`     | `opacity-60`, `disabled:cursor-not-allowed` everywhere                  |
| `disabledReason` set | Amber pill caption above the input (`text-xs text-amber-400 mb-2 text-center`) |

---

### 3.3 `ChatMessageList`

**File:** `components/chat/ChatMessageList.tsx` · `"use client"`. Renders the conversation, including markdown rendering, streaming indicators, and the collapsible sources panel.

#### Props

```ts
interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  showSources: boolean;
}
```

#### Sub-elements

- **`UserBubble`** (`memo`):

  ```tsx
  <div className="flex justify-end">
    <div className="max-w-[75%] bg-rh-green text-white rounded-[24px] px-4 py-3 text-sm leading-relaxed shadow font-medium">
      {content}
    </div>
  </div>
  ```

- **`AssistantBubble`** (`memo`):

  ```tsx
  <div className="flex gap-6">
    <Image src="/favicon.png" alt="Taxapp" width={28} height={28}
           className="shrink-0 mt-1 h-7 w-7 object-cover" />
    <div className="flex-1 min-w-0">
      <div>
        {showPhaseStatus && (
          <div className={`py-1 max-w-xs ${content ? "mb-2" : ""}`}>
            <div className="flex items-center gap-2.5 text-xs">
              <span className="h-4 w-4 rounded-full border-2 border-rh-lime border-t-transparent animate-spin" />
              <span className="text-rh-warm-white">{phaseLabel}</span>
            </div>
          </div>
        )}

        {content ? (
          <div className="prose-chat text-sm text-rh-warm-white leading-relaxed">
            {rendered /* memoized ReactMarkdown */}
          </div>
        ) : (
          isStreaming && !showPhaseStatus && (
            <div className="py-1 max-w-xs">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="h-4 w-4 rounded-full border-2 border-rh-lime border-t-transparent animate-spin" />
                <span className="text-rh-warm-white">Connecting to assistant</span>
              </div>
            </div>
          )
        )}

        {isStreaming && content && (
          <span className="inline-block h-4 w-0.5 bg-rh-lime animate-pulse ml-0.5 align-text-bottom" />
        )}
      </div>

      {showSources && sources && sources.length > 0 && !isStreaming && (
        <div className="mt-5">
          <SourcesPanel sources={sources} />
        </div>
      )}
    </div>
  </div>
  ```

  - `showPhaseStatus = isStreaming && Boolean(phaseLabel)`.
  - `rendered` is computed via `useMemo(() => <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{content}</ReactMarkdown>, [content])`.

- **`SourcesPanel`**:

  ```tsx
  <details className="mt-2 group">
    <summary className="cursor-pointer text-xs text-rh-lime hover:text-rh-warm-white font-medium list-none flex items-center gap-1 select-none">
      <Icon name="chevron-right" size="sm" className="h-3 w-3 transition-transform group-open:rotate-90" />
      Sources ({sources.length} retrieved)
    </summary>
    <div className="mt-2 space-y-2 border-l-2 border-rh-border pl-3">
      {sources.map((src, i) => {
        const label = src.metadata?.file ?? src.metadata?.form ?? src.metadata?.publication ?? `Source ${i + 1}`;
        return (
          <div key={i} className="text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium text-rh-warm-white truncate">{label}</span>
              <span className="ml-2 shrink-0 text-rh-cool-gray">relevance: {src.score.toFixed(2)}</span>
            </div>
            <p className="text-rh-cool-gray line-clamp-3 leading-relaxed">
              {src.text.length > SOURCES_TEXT_PREVIEW_LENGTH ? src.text.slice(0, SOURCES_TEXT_PREVIEW_LENGTH) + "…" : src.text}
            </p>
            {i < sources.length - 1 && <hr className="mt-2 border-rh-border" />}
          </div>
        );
      })}
    </div>
  </details>
  ```

- **`mdComponents`** (`Components` map for `ReactMarkdown`) — verbatim:

  ```tsx
  h1: <h1 className="font-serif text-xl  font-semibold text-rh-white mt-5 mb-2   first:mt-0" />
  h2: <h2 className="font-serif text-lg  font-semibold text-rh-white mt-5 mb-2   first:mt-0" />
  h3: <h3 className="font-serif text-base font-semibold text-rh-white mt-4 mb-1.5 first:mt-0" />
  p:  <p  className="mb-3 leading-[1.7] last:mb-0" />
  strong: <strong className="font-semibold text-rh-white" />
  em:     <em     className="italic text-rh-warm-gray" />
  a:      <a className="text-rh-lime underline hover:opacity-80" target="_blank" rel="noopener noreferrer" />
  ul: <ul className="list-disc    pl-5 mb-3 space-y-1 marker:text-rh-cool-gray" />
  ol: <ol className="list-decimal pl-5 mb-3 space-y-1 marker:text-rh-cool-gray" />
  li: <li className="leading-relaxed pl-1" />
  blockquote: <blockquote className="border-l-3 border-rh-border pl-4 my-3 text-rh-cool-gray italic" />
  hr: <hr className="border-rh-border my-5" />
  code (inline): <code className="bg-rh-border/60 text-rh-lime px-1.5 py-0.5 rounded text-[0.85em] font-mono" />
  code (block):  <code className="block text-rh-warm-white {className}" />
  pre: <pre className="bg-rh-surface rounded-lg p-4 overflow-x-auto mb-3 text-[0.85rem] leading-relaxed" />
  table wrapper: <div className="my-4 overflow-x-auto rounded-lg border border-rh-border">
                   <table className="w-full text-sm border-collapse" /></div>
  thead: <thead className="bg-rh-surface-2" />
  th:    <th className="text-left px-4 py-2.5 font-semibold text-rh-warm-white text-xs uppercase tracking-wider border-b border-rh-border" />
  td:    <td className="px-4 py-2.5 text-rh-warm-white border-b border-rh-border/50" />
  tr:    <tr className="even:bg-rh-surface/40 transition-colors" />
  ```

#### Top-level layout

```tsx
<div className="px-4 py-6 space-y-5">
  {messages.map((msg, i) =>
    msg.role === "user"
      ? <UserBubble key={msg.id} content={msg.content} />
      : <AssistantBubble
          key={msg.id}
          content={msg.content}
          sources={msg.sources}
          showSources={showSources}
          isStreaming={isLoading && i === lastAssistantIndex}
          phaseLabel={msg.phaseLabel}
        />
  )}
  <div ref={bottomRef} />
</div>
```

#### Behavior

- `lastAssistantIndex` is the index of the last assistant message (or `-1`). Only that bubble streams.
- `useEffect([messages])` schedules `bottomRef.current?.scrollIntoView({ behavior: "smooth" })` after `MESSAGE_LIST_AUTOSCROLL_DELAY_MS = 120 ms` via a debounced timer kept in `scrollTimer` (a `useRef`). The timer is cleared on cleanup.
- Returns `null` if `messages.length === 0` (the empty state lives in `Chat`).

---

## 4. Layout / Shell Components

### 4.1 `Sidebar`

**File:** `components/Sidebar.tsx` · `"use client"`.

#### TypeScript Interface

```ts
interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onSettingsOpen: () => void;
}
```

#### State

```ts
const [searchActive, setSearchActive] = useState(false);
const [searchQuery,  setSearchQuery]  = useState("");

const filtered = searchQuery.trim()
  ? conversations.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
  : conversations;
```

#### Outer `<aside>` (template literal)

```tsx
<aside
  className={`
    flex flex-col bg-rh-surface border-r border-rh-border h-full
    transition-all duration-300 ease-in-out overflow-hidden
    max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-[45]
    max-md:w-[min(100vw,308px)] max-md:shadow-xl
    ${isOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"}
    md:relative md:shrink-0 md:translate-x-0
    ${isOpen ? "md:w-[308px]" : "md:w-[72px]"}
  `}
>
```

#### Header

```tsx
<div className="shrink-0 px-4 py-4 overflow-hidden">
  <div className="flex items-center justify-between gap-1 w-[275px]">
    <Button variant="ghost" size="icon" onClick={onToggle}
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}>
      <Icon name="menu" size="md" />
    </Button>

    {isOpen && (
      <Button
        variant={searchActive ? "outline" : "ghost"} size="icon"
        onClick={() => { setSearchActive(v => !v); setSearchQuery(""); }}
        aria-label="Search conversations">
        <Icon name="search" size="md" />
      </Button>
    )}
  </div>

  {isOpen && searchActive && (
    <div className="mt-2">
      <Input autoFocus value={searchQuery} onChange={setSearchQuery}
             placeholder="Search conversations…" />
    </div>
  )}
</div>
```

#### Conversation list (only when `isOpen`)

```tsx
<div className="flex-1 overflow-y-auto py-2">
  {filtered.length === 0 ? (
    <p className="px-4 py-6 text-xs text-rh-cool-gray text-center ">
      {searchQuery ? "No conversations match your search." : "No conversations yet."}
    </p>
  ) : (
    <ul>
      {filtered.map(conv => (
        <li key={conv.id}>
          <button
            onClick={() => onSelectConversation(conv.id)}
            className={`w-full max-w-[calc(100%-8px)] text-left flex items-center gap-2 px-3 py-2.5 mx-1 text-sm rounded-lg transition-colors ${
              conv.id === activeConversationId
                ? "bg-rh-surface-2 text-rh-white"
                : "text-rh-warm-gray hover:bg-rh-surface-2 hover:text-rh-white"
            }`}
          >
            <Icon name="chat" size="sm" className="shrink-0 text-rh-cool-gray" />
            <span className="truncate">{conv.title}</span>
          </button>
        </li>
      ))}
    </ul>
  )}
</div>
```

> When collapsed, render `<div className="flex-1" />` instead so the footer button stays pinned.

#### Footer (Settings & Help)

```tsx
<div className="shrink-0 px-4 py-4 overflow-hidden">
  <Button
    variant="ghost"
    size={isOpen ? "medium" : "icon"}
    fullWidth={isOpen}
    justify={isOpen ? "start" : undefined}
    gap={isOpen ? "md" : undefined}
    onClick={onSettingsOpen}
    aria-label="Settings and help"
    className={isOpen ? "rounded-xl hover:bg-rh-border" : ""}
  >
    <Icon name="gear" size="md" />
    {isOpen && <span className="whitespace-nowrap">Settings &amp; Help</span>}
  </Button>
</div>
```

#### States summary

| State            | Behavior                                                                |
| ---------------- | ----------------------------------------------------------------------- |
| Open (md+)       | `md:w-[308px]`, conversation list visible                               |
| Collapsed (md+)  | `md:w-[72px]`, only icons visible                                        |
| Open (mobile)    | Fixed overlay `max-md:fixed inset-y-0 left-0 z-[45] w-[min(100vw,308px)] shadow-xl translate-x-0` |
| Closed (mobile)  | Same overlay, `-translate-x-full`                                        |
| Search active    | Search button switches to `variant="outline"`, input slides in          |
| Active item      | `bg-rh-surface-2 text-rh-white`                                          |
| Idle item        | `text-rh-warm-gray hover:bg-rh-surface-2 hover:text-rh-white`            |

---

### 4.2 `SettingsModal`

**File:** `components/SettingsModal.tsx` · `"use client"`.

#### TypeScript Interface

```ts
interface SettingsModalProps {
  showSources: boolean;
  onShowSourcesChange: (val: boolean) => void;
  topK: number;
  onTopKChange: (val: number) => void;
  onClear: () => void;
  docCount: number | null;
  backendStatus: BackendStatus;
  onClose: () => void;
}
```

#### Backdrop & shell

```tsx
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
  <div className="relative w-full max-w-sm mx-4 bg-rh-surface border border-rh-border rounded-2xl shadow-2xl"
       onClick={(e) => e.stopPropagation()}>
    {/* … */}
  </div>
</div>
```

#### Modal header

```tsx
<div className="flex items-center justify-between px-6 py-4 border-b border-rh-border">
  <Text as="h2" size="base" weight="semibold" color="white">
    Settings &amp; Help
  </Text>
  <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close settings">
    <Icon name="close" size="md" />
  </Button>
</div>
```

#### Body sections (top-to-bottom)

1. **Show retrieved sources** toggle:

   ```tsx
   <div className="flex items-center justify-between">
     <span className="text-sm text-rh-warm-white">Show retrieved sources</span>
     <button
       onClick={() => onShowSourcesChange(!showSources)}
       role="switch"
       aria-checked={showSources}
       className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-rh-lime ${
         showSources ? "bg-rh-lime" : "bg-rh-border"
       }`}
     >
       <span className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform ${
         showSources ? "translate-x-6 bg-rh-dark" : "translate-x-1 bg-rh-warm-gray"
       }`} />
     </button>
   </div>
   ```

2. **Sources to retrieve** range slider (3–15):

   ```tsx
   <div className="space-y-2">
     <div className="flex items-center justify-between">
       <label className="text-sm text-rh-warm-white">Sources to retrieve</label>
       <span className="text-sm font-semibold text-rh-lime">{topK}</span>
     </div>
     <input type="range" min={3} max={15} value={topK}
            onChange={(e) => onTopKChange(Number(e.target.value))}
            className="w-full h-2 bg-rh-border rounded-lg appearance-none cursor-pointer accent-rh-lime" />
     <div className="flex justify-between text-xs text-rh-cool-gray">
       <span>3</span><span>15</span>
     </div>
   </div>
   ```

3. **Knowledge Base** status panel:

   ```tsx
   <div className="rounded-lg bg-rh-surface-2 border border-rh-border px-4 py-3 space-y-1">
     <p className="text-xs font-semibold text-rh-cool-gray uppercase tracking-widest mb-2">
       Knowledge Base
     </p>
     {/* loading */}
     <div className="flex items-center gap-2 text-xs text-rh-warm-gray">
       <span className="inline-block h-2 w-2 rounded-full bg-rh-cool-gray animate-pulse" />
       Connecting…
     </div>
     {/* ok */}
     <div className="flex items-center gap-2 text-xs text-rh-green">
       <span className="inline-block h-2 w-2 rounded-full bg-rh-green" />
       {docCount?.toLocaleString()} documents indexed
     </div>
     {/* no_index */}
     <div className="flex items-start gap-2 text-xs text-amber-400">
       <span className="inline-block h-2 w-2 rounded-full bg-amber-400 mt-1 shrink-0" />
       <span>
         Knowledge base not found. Run{" "}
         <code className="bg-rh-surface px-1 rounded text-rh-lime">python scripts/indexer.py</code>{" "}first.
       </span>
     </div>
     {/* offline */}
     <div className="flex items-start gap-2 text-xs text-red-400">
       <span className="inline-block h-2 w-2 rounded-full bg-red-400 mt-1 shrink-0" />
       <span>
         Python backend offline. Run{" "}
         <code className="bg-rh-surface px-1 rounded text-rh-lime">npm run start:api</code>.
       </span>
     </div>
     <p className="text-xs text-rh-cool-gray pt-1">
       2025 IRS forms, instructions, and publications.
     </p>
   </div>
   ```

4. **Clear conversation** primary button:

   ```tsx
   <Button variant="secondary" size="medium" fullWidth
           onClick={() => { onClear(); onClose(); }}>
     Clear conversation
   </Button>
   ```

#### Body wrapper class

```
className="px-6 py-5 space-y-6"
```

---

## 5. Index & Barrel Re-exports

```ts
// components/index.ts
export * from "@/components/absoluteImportDummyComponents/AbsoluteImportDummyComponent";
export * from "@/components/ui";
export * from "@/components/auth";
export * from "@/components/Sidebar";
export * from "@/components/SettingsModal";
export * from "@/components/chat";

// components/ui/index.ts
export * from "@/components/ui/Button";
export * from "@/components/ui/Input";
export * from "@/components/ui/Icon";
export * from "@/components/ui/Text";

// components/auth/index.ts
export * from "@/components/auth/AuthProvider";
export * from "@/components/auth/LoginForm";
export * from "@/components/auth/LoginPageContent";

// components/chat/index.ts
export * from "@/components/chat/Chat";
export * from "@/components/chat/ChatInput";
export * from "@/components/chat/ChatMessageList";

// hooks/index.ts
export * from "@/hooks/useChat";
```

> **Important:** never import from deep paths in user code — always import from the top-level barrel:
> ```ts
> import { Button, Sidebar, SettingsModal, useAuth, ChatInput } from "@/components";
> import { useChat } from "@/hooks";
> ```

---

## 6. Reference Component

### `AbsoluteImportDummyComponent`

**File:** `components/absoluteImportDummyComponents/AbsoluteImportDummyComponent.tsx` · `"use client"`. Used purely as a smoke test for the `@/components` and `@/hooks` absolute imports. **Re-implement as-is** (it is part of the `/components` barrel export and has a corresponding route at `/absolute_import_dummy_page`):

```tsx
"use client";
import { Icon, Button, Input, Text } from "@/components";
import { useChat } from "@/hooks";

const styles = {
  container: "rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100",
};

export function AbsoluteImportDummyComponent() {
  const chat = useChat({ topK: 10 });
  const onClick = async () => { console.log("Button clicked"); await chat.sendMessage("Hello, world!"); };
  const onInputChange = (value: string) => { console.log("input changed", value); };
  const placeholder = "Enter your name";
  const text = "Hello, world!";

  return (
    <div className={styles.container}>
      <span>Absolute import OK: <code className="font-mono">{"@/components/AbsoluteImportDummy"}</code></span>
      <Icon name="menu" />
      <Button onClick={onClick}>Click me</Button>
      <Input value="" onChange={onInputChange} placeholder={placeholder} />
      <Text>{text}</Text>
    </div>
  );
}
```

---

## 7. Component-by-Component Test Matrix

For pixel-perfect parity, test each component against this matrix:

| Component         | Default | Hover | Focus | Active | Disabled | Loading | Error |
| ----------------- | ------- | ----- | ----- | ------ | -------- | ------- | ----- |
| `Button`          | ✅      | ✅    | —     | —      | ✅       | (caller)| —     |
| `Input`           | ✅      | —     | ✅    | —      | ✅       | —       | ✅    |
| `Text`            | ✅      | —     | —     | —      | —        | —       | —     |
| `Icon`            | ✅      | —     | —     | —      | —        | spinner | —     |
| `Sidebar`         | open / collapsed (md+ + mobile) · search active · empty list · active item · hover item |
| `SettingsModal`   | ✅      | —     | toggle | —     | —        | KB loading | KB no_index / offline |
| `ChatInput`       | embedded · footer · empty · has-text · loading · disabled · disabledReason |
| `ChatMessageList` | empty (returns null) · user only · assistant streaming (phase + caret) · with sources |
| `LoginForm`       | idle · sending email · email-link return · firebase error · google success |
| `LoginPageContent`| loading · error · authenticated (redirect) · unauthenticated (form) |
| `Chat`            | empty state · message state · backend offline · backend no_index · auth loading |

