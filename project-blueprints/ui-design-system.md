# UI Design System — Tax App

> **Spec Version:** 1.0
> **Source of Truth:** `tailwind.config.ts`, `styles/globals.css`, `app/layout.tsx`
> **Stack:** Next.js 16 · React 19 · Tailwind CSS v4 (`@tailwindcss/postcss`) · Geist font

This document is the **Single Source of Truth** for the visual language used across the Tax App UI. Every color, font, spacing token, and component-level styling rule is captured here. Implementations MUST consume these tokens (never hard-code raw values) so the project can be rebuilt pixel-perfect.

---

## 1. Brand Identity

| Attribute            | Value                                                              |
| -------------------- | ------------------------------------------------------------------ |
| Product name         | **Tax App** (`taxapp`)                                             |
| Tagline (login hero) | "Think tax smart, file faster."                                    |
| Tagline (metadata)   | "Tax App \| The tax accountant's sidekick"                         |
| Logo asset (raster)  | `/public/taxapp.png` (200×56 priority image)                       |
| Logo asset (vector)  | `/public/taxapp.svg`                                               |
| Avatar / favicon     | `/public/favicon.ico` · `/public/favicon.png` · `/public/favicon.svg` |
| Theme prefix         | `rh-` (legacy "Robinhood-inspired" palette)                        |

> **Note:** All theme classes are prefixed `rh-` (e.g. `bg-rh-dark`, `text-rh-lime`). Keep this prefix when porting to ensure existing class strings remain valid.

---

## 2. Color Tokens

### 2.1 Tailwind Color Extension (canonical names)

Defined in `tailwind.config.ts → theme.extend.colors`:

```ts
colors: {
  "rh-lime":       "#ccff00",
  "rh-warm-white": "#d4d0c8",
  "rh-warm-gray":  "#b3b0ab",
  "rh-cool-gray":  "#878581",
  "rh-dark":       "#1c1810",
  "rh-white":      "#ffffff",
  "rh-surface":    "#251f13",
  "rh-surface-2":  "#2e2819",
  "rh-border":     "#3a3326",
  "rh-green":      "#1a8a38",
}
```

### 2.2 CSS Custom Properties (mirrored)

Re-declared in `styles/globals.css → @layer base :root` so plain CSS (e.g. `prose-chat` overrides, scrollbars) can reference them:

```css
:root {
  --color-rh-lime:       #ccff00;
  --color-rh-warm-white: #d4d0c8;
  --color-rh-warm-gray:  #b3b0ab;
  --color-rh-cool-gray:  #878581;
  --color-rh-dark:       #1c1810;
  --color-rh-white:      #ffffff;
  --color-rh-surface:    #251f13;
  --color-rh-surface-2:  #2e2819;
  --color-rh-border:     #3a3326;
  /* NOTE: --color-rh-green is intentionally NOT declared here. */
}
```

### 2.3 Semantic Mapping

| Token            | Hex       | Role                                                           |
| ---------------- | --------- | -------------------------------------------------------------- |
| `rh-lime`        | `#ccff00` | **Primary brand accent.** Send button, primary CTA, focus ring, code-inline color, links, active toggle. |
| `rh-dark`        | `#1c1810` | **App background** (full-page canvas). Text-on-lime fill.      |
| `rh-surface`     | `#251f13` | **Sidebar background**, modal background, scrollbar track, code blocks. |
| `rh-surface-2`   | `#2e2819` | **Elevated surface**: input fields, button (secondary), bubbles, table headers, kbd background. |
| `rh-border`      | `#3a3326` | **Default border** for inputs, modals, cards, dividers.        |
| `rh-white`       | `#ffffff` | Strongest text emphasis (headings, user message text).         |
| `rh-warm-white`  | `#d4d0c8` | **Default body text** (assistant content, labels).             |
| `rh-warm-gray`   | `#b3b0ab` | Muted secondary text (sidebar idle items, italic emphasis).    |
| `rh-cool-gray`   | `#878581` | Faint tertiary text (placeholders, footers, captions).         |
| `rh-green`       | `#1a8a38` | **User chat bubble background**, "knowledge base healthy" status dot. |

### 2.4 Status / System Colors (Tailwind defaults, NOT in palette extension)

These are hard-coded directly via Tailwind's default palette where used and SHOULD NOT be added to the custom palette:

| Use case                 | Class(es)                                                |
| ------------------------ | -------------------------------------------------------- |
| Inline error border      | `border-red-500`                                         |
| Inline error text        | `text-red-400` · `text-red-300`                          |
| Error banner background  | `bg-red-900/40` · `border-red-800/60`                    |
| Loading-state error card | `border-red-700/60`                                      |
| Warning text (no_index)  | `text-amber-400` · `bg-amber-400`                        |
| Modal scrim              | `bg-black/60`                                            |
| Mobile sidebar scrim     | `bg-black/50`                                            |

### 2.5 Opacity Conventions

- Disabled controls: `disabled:opacity-50`
- Disabled send button: `opacity-50`
- Hover on default (lime) button: `hover:opacity-90`
- Even-row table tint: `even:bg-rh-surface/40`
- Subtle border on table cells: `border-rh-border/50`
- Inline code chip: `bg-rh-border/60`

---

## 3. Typography

### 3.1 Font Families

Loaded via `next/font/google` in `app/layout.tsx`:

```ts
import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
```

The variables are attached to `<html>`:

```tsx
<html className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
```

### 3.2 Tailwind Font Family Extension

Defined in `tailwind.config.ts`:

```ts
fontFamily: {
  sans:  ["var(--font-sans)",  "ui-sans-serif", "system-ui", "sans-serif"],
  serif: ["var(--font-serif)", "ui-serif",     "Georgia",   "serif"],
}
```

> **⚠️ Known mismatch (preserve as-is for parity):** the Tailwind config references `var(--font-sans)` / `var(--font-serif)`, but the layout sets `--font-geist-sans` / `--font-geist-mono`. The system therefore falls back to `ui-sans-serif` / `ui-serif` everywhere. **Replicate this exact behavior** unless you intentionally choose to fix it (in which case document the decision).

### 3.3 Type Scale (Tailwind defaults)

The project relies entirely on Tailwind's built-in size scale; **no custom font sizes** are defined.

| Token   | Size       | Used for                                                    |
| ------- | ---------- | ----------------------------------------------------------- |
| `text-xs`   | 0.75 rem  | Captions, footer hints, kbd, status pills, source previews |
| `text-sm`   | 0.875 rem | Default body, button text (medium), inputs (medium)        |
| `text-base` | 1 rem     | Buttons (large), markdown `h3`, hero subtitle              |
| `text-lg`   | 1.125 rem | Markdown `h2`                                              |
| `text-xl`   | 1.25 rem  | Markdown `h1`                                              |
| `text-2xl`  | 1.5 rem   | Empty-state hero ("Welcome to taxapp") on mobile          |
| `text-3xl`  | 1.875 rem | Empty-state hero on `sm:` breakpoint                       |
| `text-4xl`  | 2.25 rem  | Login hero on mobile                                       |
| `text-5xl`  | 3 rem     | Login hero on `sm:` breakpoint                             |

### 3.4 Font Weights

| Class           | Used for                                                         |
| --------------- | ---------------------------------------------------------------- |
| `font-normal`   | Default body                                                     |
| `font-medium`   | Buttons, sidebar items, source labels                            |
| `font-semibold` | Headings (h1–h3), inline strong, modal title, table headers      |
| `font-bold`     | (Available via `Text weight="bold"`, no current usage)           |

### 3.5 Specialty Type Treatments

| Element                | Class string                                                                 |
| ---------------------- | ---------------------------------------------------------------------------- |
| Empty-state hero       | `font-serif text-2xl sm:text-3xl font-semibold text-rh-white tracking-tight` |
| Login hero             | `text-4xl font-semibold tracking-tight text-rh-white sm:text-5xl`            |
| Markdown `h1`/`h2`/`h3`| `font-serif … font-semibold text-rh-white`                                   |
| Modal title            | `text-base font-semibold text-rh-white` (via `<Text as="h2" weight="semibold" color="white">`) |
| Section eyebrow        | `text-xs font-semibold text-rh-cool-gray uppercase tracking-widest`          |
| Inline `code`          | `bg-rh-border/60 text-rh-lime px-1.5 py-0.5 rounded text-[0.85em] font-mono` |
| Block `pre`            | `bg-rh-surface rounded-lg p-4 overflow-x-auto text-[0.85rem] leading-relaxed`|
| Body line-height       | `leading-relaxed` (1.625) for buttons/text · `leading-[1.7]` for paragraphs  |

---

## 4. Spacing & Layout Tokens

The project uses **Tailwind's default 4-px spacing scale** with no overrides.

### 4.1 Frequently used spacing classes

| Token           | px    | Usage                                                                   |
| --------------- | ----- | ----------------------------------------------------------------------- |
| `gap-1`         | 4     | Sidebar header inner gap                                                |
| `gap-2` / `gap-2.5` | 8 / 10 | Button content gap, status pill                                     |
| `gap-3`         | 12    | "Sign out" header, modal divider, large button gap                      |
| `gap-6`         | 24    | Assistant bubble gap (avatar ↔ content)                                  |
| `px-3 py-2.5`   | —     | Sidebar conversation row                                                |
| `px-4 py-2`     | —     | Chat input pill padding (`rounded-[26px]`)                              |
| `px-4 py-4`     | —     | Sidebar header / footer & main header                                   |
| `px-6 py-4`     | —     | Modal header                                                            |
| `px-6 py-5`     | —     | Modal body                                                              |
| `space-y-5`     | 20    | Chat message list                                                       |
| `space-y-6`     | 24    | Modal body sections                                                     |
| `mb-3`          | 12    | Markdown paragraph bottom                                               |
| `my-4`          | 16    | Markdown table block                                                    |

### 4.2 Layout / Container Widths

| Constant                  | Value          | Used for                                            |
| ------------------------- | -------------- | --------------------------------------------------- |
| Chat content max width    | `max-w-[760px]`| Centered `<main>` chat column                       |
| Sidebar (expanded)        | `308 px`       | `md:w-[308px]` and mobile `w-[min(100vw,308px)]`    |
| Sidebar (collapsed)       | `72 px`        | `md:w-[72px]`                                       |
| Sidebar header inner      | `275 px`       | `w-[275px]` flex row clamp                          |
| Sidebar item right-pad    | `100% − 8 px`  | `max-w-[calc(100%-8px)]`                            |
| Settings modal width      | `max-w-sm`     | (24 rem ≈ 384 px) with `mx-4` gutter                |
| Login hero container      | `max-w-5xl`    | Outer wrapper                                       |
| Login form card           | `max-w-md`     | (28 rem)                                            |
| User chat bubble          | `max-w-[75%]`  | Aligned right                                       |
| Phase status block        | `max-w-xs`     | Loading indicator container                         |
| Privacy page              | `max-w-3xl`    | Light-theme document column                         |
| Assistant avatar          | `28 × 28 px`   | `<Image width={28} height={28}>`                    |

### 4.3 Breakpoints

Default Tailwind only:

| Prefix | Min-width |
| ------ | --------- |
| `sm:`  | 640 px    |
| `md:`  | 768 px (the **only** custom break-relevant in code: sidebar fixed/relative switch) |
| `lg:`  | 1024 px (unused) |

The `isMobile()` helper considers viewport `≤ 767 px` as mobile (matches `max-md:`).

---

## 5. Border Radius

| Token             | Value      | Used for                                                |
| ----------------- | ---------- | ------------------------------------------------------- |
| `rounded`         | 4 px       | kbd, inline code chip                                   |
| `rounded-md`      | 6 px       | Button `small`                                          |
| `rounded-lg`      | 8 px       | Button `medium` & `icon`, range slider, status panel, sidebar item, code `pre`, table wrapper |
| `rounded-xl`      | 12 px      | Button `large`, sidebar settings button                 |
| `rounded-2xl`     | 16 px      | Login form card, settings modal, error card            |
| `rounded-[24px]`  | 24 px      | User chat bubble                                        |
| `rounded-[26px]`  | 26 px      | Inputs (text + chat input pill)                         |
| `rounded-full`    | 9999 px    | Send button, toggle pill, status dots, spinner          |
| `rounded-sm`      | 2 px       | Logo image rounding (header)                            |
| `rounded-3px`     | (raw 3px)  | Scrollbar thumb (`border-radius: 3px`)                  |

---

## 6. Shadows & Elevation

| Token         | Used for                                  |
| ------------- | ----------------------------------------- |
| `shadow`      | User message bubble                       |
| `shadow-xl`   | Mobile sidebar (`max-md:shadow-xl`), login form card, error card |
| `shadow-2xl`  | Settings modal                            |

No custom shadow definitions exist; all shadows use Tailwind defaults.

---

## 7. Z-Index Layers

| Layer     | Value | Used for                                  |
| --------- | ----- | ----------------------------------------- |
| Base      | auto  | Page content                              |
| Mobile sidebar scrim | `z-30`  | Backdrop while sidebar is open on mobile |
| Mobile sidebar       | `z-[45]` | Above scrim, below modal                |
| Settings modal       | `z-50`  | Top-most overlay                         |

---

## 8. Transitions & Motion

| Token                 | Used for                                         |
| --------------------- | ------------------------------------------------ |
| `transition-colors`   | Buttons, sidebar items, links, table rows        |
| `transition`          | Inputs                                           |
| `transition-all duration-300 ease-in-out` | Sidebar width / translate animation |
| `transition-transform`| Toggle pill knob, chevron rotation               |
| `animate-spin`        | Spinner icon, loading borders, login loader      |
| `animate-pulse`       | Streaming caret indicator, "loading" status dot  |

---

## 9. Custom CSS (Globals)

Defined in `styles/globals.css` outside `@layer base`.

### 9.1 Global page sizing

```css
html, body { height: 100%; }
```

### 9.2 Custom scrollbar (WebKit only)

```css
::-webkit-scrollbar         { width: 6px; }
::-webkit-scrollbar-track   { background: var(--color-rh-surface); }
::-webkit-scrollbar-thumb   { background: var(--color-rh-border); border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: var(--color-rh-cool-gray); }
```

### 9.3 `.prose-chat` overrides

Applied to the assistant markdown container. Required to keep first/last spacing tight, normalize nested lists, render checkboxes with the lime accent, and theme `<hr>` / `<del>`.

```css
.prose-chat > *:first-child { margin-top: 0 !important; }
.prose-chat > *:last-child  { margin-bottom: 0 !important; }

.prose-chat pre code {
  background: transparent;
  padding: 0;
  color: var(--color-rh-warm-white);
  font-size: inherit;
  border-radius: 0;
}

.prose-chat ul ul,
.prose-chat ol ol,
.prose-chat ul ol,
.prose-chat ol ul {
  margin-top: 0.25rem;
  margin-bottom: 0.25rem;
}

.prose-chat li > p          { margin-bottom: 0.25rem; }
.prose-chat li > p:last-child { margin-bottom: 0; }

.prose-chat table tr:last-child td { border-bottom: none; }

.prose-chat hr {
  border-color: var(--color-rh-border);
  margin-top: 1.25rem;
  margin-bottom: 1.25rem;
}

.prose-chat input[type="checkbox"] {
  appearance: none;
  width: 1rem;
  height: 1rem;
  border: 1.5px solid var(--color-rh-cool-gray);
  border-radius: 3px;
  vertical-align: middle;
  margin-right: 0.4rem;
  position: relative;
  top: -1px;
}
.prose-chat input[type="checkbox"]:checked {
  background: var(--color-rh-lime);
  border-color: var(--color-rh-lime);
}
.prose-chat input[type="checkbox"]:checked::after {
  content: "✓";
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--color-rh-dark);
}

.prose-chat del {
  color: var(--color-rh-cool-gray);
  text-decoration: line-through;
}
```

---

## 10. Tailwind Configuration File (verbatim)

> **`tailwind.config.ts`** — copy verbatim into the new project.

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "rh-lime":       "#ccff00",
        "rh-warm-white": "#d4d0c8",
        "rh-warm-gray":  "#b3b0ab",
        "rh-cool-gray":  "#878581",
        "rh-dark":       "#1c1810",
        "rh-white":      "#ffffff",
        "rh-surface":    "#251f13",
        "rh-surface-2":  "#2e2819",
        "rh-border":     "#3a3326",
        "rh-green":      "#1a8a38",
      },
      fontFamily: {
        sans:  ["var(--font-sans)",  "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "ui-serif",     "Georgia",   "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
```

> **`styles/globals.css`** must start with the directives below to wire Tailwind v4 + the legacy config-based theme:

```css
@import "tailwindcss";
@config "../tailwind.config.ts";

@layer base {
  :root {
    /* … see §2.2 for full list … */
  }
  html, body { height: 100%; }
}

/* … see §9.2 and §9.3 for scrollbar + prose-chat blocks … */
```

> **`postcss.config.mjs`**

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
export default config;
```

---

## 11. Accessibility & Focus

- All custom buttons rely on `transition-colors` + `disabled:opacity-50 disabled:cursor-not-allowed`.
- Inputs use `focus:outline-none focus:ring-2 focus:ring-rh-lime focus:border-transparent`.
- Toggle switch: `focus:outline-none focus:ring-2 focus:ring-rh-lime`, exposes `role="switch"` + `aria-checked`.
- Icons render with `aria-hidden="true"`.
- Sidebar nav buttons must include `aria-label` (collapse, search, settings).
- Mobile menu open button: `aria-label="Open menu"`.
- `<details><summary>` is used for collapsible sources with `cursor-pointer` and `select-none` (no custom marker — replaced by chevron icon that rotates `group-open:rotate-90`).

---

## 12. Summary Cheatsheet

```
Background                bg-rh-dark
Elevated surface          bg-rh-surface  (sidebar, modal, code blocks)
Inputs / cards            bg-rh-surface-2
Borders                   border-rh-border
Default text              text-rh-warm-white
Strong text               text-rh-white
Muted text                text-rh-warm-gray
Faint text                text-rh-cool-gray
Brand accent              bg-rh-lime / text-rh-lime  (focus ring: ring-rh-lime)
User bubble               bg-rh-green text-white rounded-[24px]
Send button (active)      bg-rh-lime text-rh-dark rounded-full
Send button (idle)        bg-rh-border text-rh-cool-gray rounded-full opacity-50
Inputs (pill)             rounded-[26px] bg-rh-surface-2 border-rh-border focus:ring-rh-lime
Modal scrim               fixed inset-0 z-50 bg-black/60
```
