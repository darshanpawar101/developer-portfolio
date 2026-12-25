# Theme Reference — Dev Portfolio

Portable design-system reference extracted from this project. Use it to apply the same visual language to other apps (Next.js, React, static sites, etc.).

---

## Theme identity

| Attribute | Value |
|-----------|-------|
| **Name** | Event Horizon |
| **Mood** | Premium, cinematic, technical — UI that feels continuous with the black-hole accretion background |
| **Palette family** | Cool blue-gray neutrals (hue ~255) + cosmic violet accent (hue ~272–275) + amber ISCO warm (hue ~55) |
| **Color space** | OKLCH (preferred) — perceptually uniform, great for light/dark pairs |
| **UI kit** | shadcn/ui — **new-york** style, CSS variables enabled |
| **CSS framework** | Tailwind CSS v4 |
| **Theme switching** | `next-themes` — class-based (`.dark` on `<html>`), default **dark** |
| **Fonts** | [Syne](https://fonts.google.com/specimen/Syne) (display/headings), [Manrope](https://fonts.google.com/specimen/Manrope) (body/UI), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) (labels/code) |

### Design principles (from the UI)

- Favor **calm contrast** over harsh black/white jumps.
- Accents echo the accretion disk: **cool violet** for structure, **warm amber** for heat/energy.
- Surfaces feel **layered** (glass, blur, soft cosmic radials) rather than flat.
- **Rounded geometry** — pills for CTAs, `rounded-xl` / `rounded-2xl` for cards.
- Motion is **smooth and understated** (ease-out curves, ~180–700ms).

---

## Color tokens

All semantic colors are defined as CSS custom properties on `:root` (light) and `.dark` (dark). Tailwind maps them via `@theme inline` in `globals.css`.

### Light theme (`:root`)

| Token | OKLCH | Role |
|-------|-------|------|
| `--background` | `oklch(0.965 0.008 255)` | Page background — soft cool off-white |
| `--foreground` | `oklch(0.16 0.018 250)` | Primary text — deep blue-gray |
| `--card` | `oklch(0.985 0.004 255)` | Card / elevated surface |
| `--card-foreground` | `oklch(0.16 0.018 250)` | Text on cards |
| `--popover` | `oklch(0.99 0.004 255)` | Popover / dropdown surface |
| `--popover-foreground` | `oklch(0.16 0.018 250)` | Text on popovers |
| `--primary` | `oklch(0.28 0.04 265)` | Primary actions — deep violet-slate |
| `--primary-foreground` | `oklch(0.99 0.004 255)` | Text on primary buttons |
| `--secondary` | `oklch(0.93 0.012 255)` | Secondary surfaces / chips |
| `--secondary-foreground` | `oklch(0.24 0.026 250)` | Text on secondary surfaces |
| `--muted` | `oklch(0.92 0.01 255)` | Muted backgrounds |
| `--muted-foreground` | `oklch(0.48 0.02 255)` | Secondary / helper text |
| `--accent` | `oklch(0.52 0.19 275)` | Cosmic violet — cool disk / photon ring |
| `--accent-foreground` | `oklch(0.99 0.004 255)` | Text on accent surfaces |
| `--accent-warm` | `oklch(0.62 0.155 55)` | Amber ISCO highlight |
| `--accent-glow` | `oklch(0.62 0.18 275)` | Soft violet glow for radials |
| `--accent-warm-glow` | `oklch(0.72 0.14 55)` | Soft amber glow for radials |
| `--destructive` | `oklch(0.58 0.18 28)` | Errors / destructive actions — warm red |
| `--border` | `oklch(0.84 0.014 255)` | Borders, dividers |
| `--input` | `oklch(0.89 0.012 255)` | Input field backgrounds |
| `--ring` | `oklch(0.52 0.19 275)` | Focus rings (matches accent) |

### Dark theme (`.dark`)

| Token | OKLCH | Role |
|-------|-------|------|
| `--background` | `oklch(0.12 0.015 250)` | Page background — near-black blue-gray |
| `--foreground` | `oklch(0.95 0.006 250)` | Primary text — soft off-white |
| `--card` | `oklch(0.165 0.018 250)` | Card surface |
| `--card-foreground` | `oklch(0.95 0.006 250)` | Text on cards |
| `--popover` | `oklch(0.145 0.018 250)` | Popover surface |
| `--popover-foreground` | `oklch(0.95 0.006 250)` | Text on popovers |
| `--primary` | `oklch(0.94 0.008 250)` | Primary actions — light (inverted) |
| `--primary-foreground` | `oklch(0.13 0.018 250)` | Text on primary buttons |
| `--secondary` | `oklch(0.205 0.018 250)` | Secondary surfaces |
| `--secondary-foreground` | `oklch(0.92 0.006 250)` | Text on secondary |
| `--muted` | `oklch(0.205 0.018 250)` | Muted backgrounds |
| `--muted-foreground` | `oklch(0.68 0.012 250)` | Secondary text |
| `--accent` | `oklch(0.74 0.16 272)` | Brighter luminous violet |
| `--accent-foreground` | `oklch(0.12 0.02 255)` | Text on accent |
| `--accent-warm` | `oklch(0.78 0.14 55)` | Amber ISCO highlight |
| `--accent-glow` | `oklch(0.72 0.17 272)` | Soft violet glow |
| `--accent-warm-glow` | `oklch(0.78 0.14 55)` | Soft amber glow |
| `--destructive` | `oklch(0.62 0.18 28)` | Destructive — slightly brighter red |
| `--border` | `oklch(0.26 0.022 255)` | Borders |
| `--input` | `oklch(0.26 0.022 255)` | Input backgrounds |
| `--ring` | `oklch(0.74 0.16 272)` | Focus rings |

### Accent & decorative colors

| Name | Token / Value | Usage |
|------|---------------|-------|
| **Cosmic violet** | `--accent` / `--accent-glow` | Eyebrows, rings, badges, radials |
| **Amber ISCO** | `--accent-warm` / `--accent-warm-glow` | Secondary heat accents, text gradient mid-stop |
| **Status green** | `emerald-400` / `#34D399` | Availability indicator dot |
| **Status green glow** | `rgba(52, 211, 153, 0.14)` | Pulsing ring around status dot |

#### Background radial gradients

Uses `color-mix` on `--accent-glow` and `--accent-warm-glow` (see `.bg-radial-page` in `globals.css`).

#### Text gradient

`.text-gradient-accent` — cool → warm → cool (accretion temperature curve).

#### Black hole background

The page background is a ray-traced black hole (`ParticleBackgroundV2`). Light rays are integrated through a Schwarzschild metric (units of rs = 1; constants in `SCHWARZSCHILD` in `blackhole/config.ts`), so the shadow size (critical impact parameter 3√3/2), the far side of the disk lensed over the shadow, the lower secondary image and the thin photon ring all come from the same model. The disk is a thin, slightly corrugated plasma slab from the ISCO (r = 3) to r = 12 with a Novikov-Thorne-like temperature profile, T ∝ r^-3/4 (1 - √(r_in/r))^1/4, held at its peak inward of the peak radius so the inner rim stays the hottest colour, and domain-warped turbulence (billows, ridged filaments, dark lanes, hotspots) advected at the Keplerian rate. The shear age restarts every 8 s (`FLOW_PERIODS` in `blackhole/config.ts`) with two noise copies crossfaded half a period apart, so the turbulence never winds up into concentric grooves. Brightness and colour temperature are scaled by the relativistic redshift factor g (Doppler from the Schwarzschild circular-orbit speed, times gravitational redshift; intensity ∝ g³, soft-compressed above 1; colour shifts by g^0.62), so the approaching side is brighter and whiter and the receding side dimmer and redder without washing out to a flat cream. Temperature maps to colour through an artistic warm palette: white-hot and gold at the inner edge, amber in the middle, crimson at the rim, with faint blue and violet ionisation in the dark lanes and outer filaments. Beyond the disk, faint broken violet, blue and cyan tidal streams (out to r = 19.5) orbit in the same direction at their Keplerian rates and are lensed, beamed and slab-shaded by the same model. Disk crossings are refined along each ray step, and noise detail finer than the pixel footprint (which grows with distance and lensing) fades to its mean, so the stretched lensed arcs stay free of moiré. Background stars are drawn as round screen-space points through the lens Jacobian, so they brighten near the shadow instead of smearing into streaks. On first load the disk ignites from the ISCO outward while its rotation eases up from rest, always clockwise. This is a real-time approximation, not full GR radiative transfer: step counts are finite, so the highest-order photon-ring images are approximated by a thin residual term. In dark theme an HDR bloom pass (`BloomPipeline`) renders the scene to a half-float target, blurs the bright disk and photon ring and composites with a filmic tone map for a brighter, cinematic glow; light theme and GPUs without float render targets render directly, drawing the same light as saturated ink on the pale page. A separate GPU dust field adds lensed particles. The hole is horizontally centred at every width; smaller screens also lift, shrink and dim it.

---

## Copy-paste CSS (minimal port)

Drop this into any project's global stylesheet. Adjust font imports separately.

```css
:root {
  --background: oklch(0.965 0.008 255);
  --foreground: oklch(0.16 0.018 250);
  --card: oklch(0.985 0.004 255);
  --card-foreground: oklch(0.16 0.018 250);
  --popover: oklch(0.99 0.004 255);
  --popover-foreground: oklch(0.16 0.018 250);
  --primary: oklch(0.29 0.035 250);
  --primary-foreground: oklch(0.99 0.004 255);
  --secondary: oklch(0.93 0.012 250);
  --secondary-foreground: oklch(0.24 0.026 250);
  --muted: oklch(0.92 0.01 250);
  --muted-foreground: oklch(0.48 0.018 250);
  --accent: oklch(0.61 0.14 265);
  --accent-foreground: oklch(0.985 0.004 255);
  --destructive: oklch(0.58 0.18 28);
  --border: oklch(0.84 0.012 250);
  --input: oklch(0.89 0.012 250);
  --ring: oklch(0.61 0.14 265);
}

.dark {
  --background: oklch(0.12 0.015 250);
  --foreground: oklch(0.95 0.006 250);
  --card: oklch(0.165 0.018 250);
  --card-foreground: oklch(0.95 0.006 250);
  --popover: oklch(0.145 0.018 250);
  --popover-foreground: oklch(0.95 0.006 250);
  --primary: oklch(0.94 0.008 250);
  --primary-foreground: oklch(0.13 0.018 250);
  --secondary: oklch(0.205 0.018 250);
  --secondary-foreground: oklch(0.92 0.006 250);
  --muted: oklch(0.205 0.018 250);
  --muted-foreground: oklch(0.68 0.012 250);
  --accent: oklch(0.68 0.14 265);
  --accent-foreground: oklch(0.11 0.012 250);
  --destructive: oklch(0.62 0.18 28);
  --border: oklch(0.255 0.018 250);
  --input: oklch(0.255 0.018 250);
  --ring: oklch(0.68 0.14 265);
}
```

### Tailwind CSS v4 `@theme` bridge

If using Tailwind v4 + shadcn, also add:

```css
@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --radius-2xl: 16px;
}
```

### Tailwind CSS v3 `tailwind.config` bridge

For Tailwind v3 projects, map tokens in `theme.extend.colors`:

```js
colors: {
  background: "var(--background)",
  foreground: "var(--foreground)",
  card: { DEFAULT: "var(--card)", foreground: "var(--card-foreground)" },
  popover: { DEFAULT: "var(--popover)", foreground: "var(--popover-foreground)" },
  primary: { DEFAULT: "var(--primary)", foreground: "var(--primary-foreground)" },
  secondary: { DEFAULT: "var(--secondary)", foreground: "var(--secondary-foreground)" },
  muted: { DEFAULT: "var(--muted)", foreground: "var(--muted-foreground)" },
  accent: { DEFAULT: "var(--accent)", foreground: "var(--accent-foreground)" },
  destructive: { DEFAULT: "var(--destructive)", foreground: "var(--destructive-foreground)" },
  border: "var(--border)",
  input: "var(--input)",
  ring: "var(--ring)",
}
```

---

## Typography

### Font families

| Token | Source | Usage |
|-------|--------|-------|
| `--font-geist-sans` | `Geist` from `next/font/google` | Body, headings, UI |
| `--font-geist-mono` | `Geist_Mono` from `next/font/google` | Eyebrow labels, monogram badge |

**Next.js setup**
```tsx
import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// On <body>: className={`${geistSans.variable} ${geistMono.variable} antialiased`}
```

**Non-Next fallback**
```css
--font-geist-sans: "Geist", ui-sans-serif, system-ui, sans-serif;
--font-geist-mono: "Geist Mono", ui-monospace, monospace;
```

### Type scale (as used in components)

| Element | Classes / styles |
|---------|------------------|
| **Hero H1** | `text-[clamp(2.45rem,11vw,5.25rem)] font-semibold leading-[1] lg:leading-[0.98]` |
| **Section H2** | `text-3xl md:text-5xl font-semibold leading-tight` |
| **Project H3** | `text-3xl md:text-5xl font-semibold leading-tight` |
| **Lead paragraph** | `text-xl leading-9 text-foreground` |
| **Body** | `text-base leading-8 text-muted-foreground` |
| **Small / meta** | `text-sm leading-7 text-muted-foreground` |
| **Eyebrow** | `font-mono text-xs font-[650] uppercase` + `color: var(--accent)` |
| **Metric value** | `text-xl sm:text-2xl font-semibold` |
| **Badge / chip** | `text-xs font-medium` |

### Text rendering

```css
body {
  text-rendering: geometricPrecision;
}
```

---

## Spacing & layout

### Content width

```css
.section-content {
  width: min(100% - 2rem, 1180px);
  margin-inline: auto;
}
```

### Section vertical rhythm

```css
.section-shell {
  position: relative;
  padding-block: clamp(5rem, 9vw, 8rem);
}
```

### Common layout patterns

| Pattern | Value |
|---------|-------|
| Navbar height | `h-16` (64px) |
| Hero min height | `min-h-[88svh]` |
| Grid gap (sections) | `gap-10` / `lg:gap-16` |
| Card padding | `p-4` – `p-10` depending on breakpoint |
| Page horizontal gutter | `2rem` total (via `section-content`) |

---

## Border radius

| Token | Value | Typical use |
|-------|-------|-------------|
| `--radius-sm` | `4px` | Small controls |
| `--radius-md` | `6px` | Default buttons (shadcn) |
| `--radius-lg` | `8px` | — |
| `--radius-xl` | `12px` | Cards, inner image frames |
| `--radius-2xl` | `16px` | Hero surface, project cards |
| **Pill** | `rounded-full` | CTAs, badges, theme toggle |

---

## Surfaces, borders & shadows

### `.surface` — elevated card treatment

```css
.surface {
  background:
    linear-gradient(
      180deg,
      color-mix(in oklch, var(--card) 96%, white 4%),
      color-mix(in oklch, var(--card) 88%, black 12%)
    );
  border: 1px solid color-mix(in oklch, var(--border) 78%, transparent);
  box-shadow: 0 24px 80px color-mix(in oklch, black 24%, transparent);
}
```

### Glass / frosted patterns

| Pattern | Classes |
|---------|---------|
| Navbar | `bg-background/82 backdrop-blur-xl border-b border-border/70` |
| Availability pill | `bg-card/80 backdrop-blur border border-border shadow-sm` |
| Metric tile | `bg-background/72 backdrop-blur` |
| Outline button | `bg-card/70 border-border/80` |

### Standard card (shadcn)

`bg-card text-card-foreground rounded-xl border py-6 shadow-sm`

### Grid overlay (background)

Dual-scale technical grid (fine 48px + major 192px), full-viewport with a soft radial vignette. Theme-aware via `color-mix` on `--border` / `--foreground`.

```css
.bg-grid-overlay {
  opacity: 0.4; /* 0.5 in .dark */
  background-image:
    /* Fine — 48px */
    linear-gradient(to right, color-mix(in oklch, var(--border) 55%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--border) 55%, transparent) 1px, transparent 1px),
    /* Major — 192px */
    linear-gradient(to right, color-mix(in oklch, var(--foreground) 12%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 12%, transparent) 1px, transparent 1px);
  background-size: 48px 48px, 48px 48px, 192px 192px, 192px 192px;
  mask-image: radial-gradient(ellipse 85% 75% at 50% 40%, black 20%, transparent 75%);
}
```

### Fade-to-background overlay

`bg-gradient-to-b from-background/10 via-background/62 to-background`

---

## Interactive states

### Focus visible (global)

```css
*:focus-visible {
  outline: none;
  ring: 2px var(--ring);
  ring-offset: 2px var(--background);
}
```

Tailwind equivalent: `ring-2 ring-ring ring-offset-2 ring-offset-background`

### Links (`.quiet-link`)

```css
.quiet-link {
  color: var(--muted-foreground);
  transition: color 180ms ease, border-color 180ms ease, background-color 180ms ease;
}
.quiet-link:hover {
  color: var(--foreground);
}
```

### Text selection

`selection:bg-primary/30 selection:text-primary`

### Button focus (shadcn)

`focus-visible:ring-ring/50 focus-visible:ring-[3px]`

### Hover micro-interactions

- Icon nudge: `group-hover:translate-x-0.5 group-hover:-translate-y-0.5` (200ms)
- Image zoom: `group-hover:scale-[1.025]` (500ms)

---

## Motion & animation

### Easing curve (Framer Motion)

```ts
const ease = [0.16, 1, 0.3, 1] as const; // smooth ease-out
```

### Reveal animations

| Element | Initial | Animate | Duration |
|---------|---------|---------|----------|
| Hero copy | `opacity: 0, y: 18` | `opacity: 1, y: 0` | 700ms |
| Hero visual | `opacity: 0, y: 24, scale: 0.98` | `opacity: 1, y: 0, scale: 1` | 800ms (100ms delay) |

### Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
```

Also respect `useReducedMotion()` from Framer Motion in JS-driven animations.

---

## Component recipes

### Eyebrow label

```html
<p class="eyebrow">Section label</p>
```

```css
.eyebrow {
  color: var(--accent);
  font-family: var(--font-geist-mono);
  font-size: 0.75rem;
  font-weight: 650;
  text-transform: uppercase;
}
```

### Primary CTA (pill)

`h-12 rounded-full px-6` + default Button variant (`bg-primary text-primary-foreground`)

### Accent metric badge

`rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent`

### Status availability chip

```html
<span class="size-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.14)]"></span>
```

### Principle / list item row

`rounded-xl border border-border bg-card/62 p-4` + accent dot `size-1.5 rounded-full bg-accent`

### Section divider line

`h-px bg-gradient-to-r from-transparent via-border to-transparent`

---

## Theme provider setup

This project uses **manual** light/dark toggle (no system preference).

```tsx
import { ThemeProvider } from "next-themes";

<ThemeProvider
  attribute="class"
  defaultTheme="light"
  themes={["light", "dark"]}
  enableSystem={false}
  disableTransitionOnChange={false}
>
  {children}
</ThemeProvider>
```

Toggle pattern:
```tsx
const isDark = theme !== "light";
setTheme(isDark ? "light" : "dark");
```

---

## How to apply this theme to another project

### 1. shadcn/ui project (recommended)

1. Ensure `cssVariables: true` in `components.json`.
2. Replace `:root` and `.dark` blocks in `globals.css` with the **Copy-paste CSS** section above.
3. Add `@theme inline` block if using Tailwind v4.
4. Set `baseColor` to `neutral` (or keep custom — tokens override base).
5. Install fonts: Geist Sans + Geist Mono.
6. Add utility classes: `.section-content`, `.section-shell`, `.eyebrow`, `.surface`, `.quiet-link`.
7. Wire `next-themes` (or equivalent) with `attribute="class"`.

### 2. Plain CSS / other frameworks

1. Paste the `:root` / `.dark` variables into your global CSS.
2. Map variables to your framework's theme config (see Tailwind v3 example).
3. Set `background-color: var(--background)` and `color: var(--foreground)` on `body`.
4. Import Geist fonts or substitute Inter + JetBrains Mono for a close match.

### 3. Design tools (Figma, etc.)

| Role | Light | Dark |
|------|-------|------|
| Background | `oklch(96.5% 0.008 255)` | `oklch(12% 0.015 250)` |
| Text | `oklch(16% 0.018 250)` | `oklch(95% 0.006 250)` |
| Accent | `oklch(61% 0.14 265)` | `oklch(68% 0.14 265)` |
| Accent hex ref | `#7C8CFF` region | same family, +brightness |
| Border | `oklch(84% 0.012 250)` | `oklch(25.5% 0.018 250)` |

### 4. Checklist after porting

- [ ] Light and dark backgrounds feel cool-toned, not warm gray
- [ ] Accent appears on eyebrows, focus rings, and highlights only
- [ ] Cards use subtle borders + optional `.surface` gradient
- [ ] CTAs use `rounded-full` for primary actions
- [ ] Muted text uses `--muted-foreground`, not lowered opacity on foreground
- [ ] Focus states use `--ring` color
- [ ] Optional: radial `#7C8CFF` glow in page background

---

## Source files in this repo

| File | Contents |
|------|----------|
| `src/app/globals.css` | CSS variables, `@theme`, utility classes |
| `src/app/layout.tsx` | Font loading, ThemeProvider, body classes |
| `src/components/theme-provider.tsx` | next-themes wrapper |
| `src/components/ParticleBackgroundV2.tsx` | Ray-traced black hole background, grid, radials |
| `src/components/blackhole/` | Black hole shaders, dust, framing and quality tiers |
| `src/components/layout/Navbar.tsx` | Theme toggle, glass header |
| `src/components/sections/HeroSection.tsx` | Typography scale, status dot, surface card |
| `components.json` | shadcn config (`new-york`, `neutral`, CSS variables) |

---

## Quick reference — token map

```
background          → page canvas
foreground          → primary text
card                → elevated panels
primary             → main CTA fill (dark in light mode, light in dark mode)
secondary           → chips, secondary buttons, image placeholders
muted               → subtle fills
muted-foreground    → supporting copy
accent              → brand highlight (periwinkle)
destructive         → errors
border              → dividers, outlines
ring                → focus (same hue as accent)
```
