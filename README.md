# Nafij Islam — Portfolio (Nafij OS)

Interactive macOS-inspired portfolio web application built for **[nafij.com](https://www.nafij.com/)** with **Next.js 14 (App Router)**, featuring a 60fps desktop window manager with spring FLIP transitions and Full Screen mode, an adaptive **mobile iOS shell** under `768px`, a recruiter-friendly **Classic Portfolio View**, SEO-prerendered routes (`/about`, `/projects`, `/contact`), an integrated **Gemini Live Voice + Streaming Text AI Assistant**, live **Dhaka Weather** via MET Norway, an interactive **Calendar** & **World Clock**, a lazy-loaded **pdf.js Resume Viewer**, and a **Photos Library**.

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | Next.js `14.2` (App Router) | Static prerendering (`/` `/about` `/projects` `/contact`), serverless API routes, `next/image` AVIF/WebP, PDF redirects |
| UI & Language | React `18.3`, TypeScript `5.8` (`strict`) | Component architecture & strict static typing |
| Styling & Tokens | Tailwind CSS `3.4`, Lucide React, React Icons | Single CSS token design system (`globals.css`), enforced via `check:colors` |
| Animation | Framer Motion `12` | GPU-composited (`transform`/`opacity`) springs, FLIP widget-to-window zoom, genie minimize |
| State | Zustand `5` | Window manager, bounds clamping, deep-link URL sync, Control Center, Tour & Notification Center |
| PDF Viewer | `pdfjs-dist` `6.5` | Dynamically loaded in-OS Resume PDF renderer with retina canvas scaling, print iframe & fallbacks |
| Voice AI | `@google/genai` (Gemini Live API) | Ephemeral server tokens (`/api/voice-token`), AudioWorklet `16kHz` mic -> `24kHz` PCM audio (protected) |
| Text AI | Vercel `ai` + `@ai-sdk/google` | Streaming chat completions (`/api/chat`) scoped strictly to portfolio data (protected) |
| Live Weather | MET Norway Locationforecast `2.0` | Cached (`revalidate: 1800`) server proxy at `/api/weather` for Dhaka (`23.81, 90.41`) |
| Abuse Protection | Upstash Redis REST / memory fallback | Origin checks, per-IP rate limiting, daily cap, `3m` session & `45s` silence cutoffs |
| Contact Form | Web3Forms | Serverless inquiry submission in Mail app and `/contact` |
| Media Pipeline | `sharp` | Build-time EXIF/GPS-stripped WebP/AVIF asset optimization (`scripts/process-images.mjs`) |
| E2E Testing | Playwright `@playwright/test` | Automated Desktop (`1440x900`) and Mobile (`390x844`) smoke verification |

---

## Folder Structure

```text
├── next.config.mjs                # AVIF/WebP next/image config, PDF redirects & dev/build distDir isolation
├── playwright.config.ts           # Playwright Desktop Chrome E2E configuration
├── scripts/
│   ├── check-colors.mjs           # Enforces CSS variable tokens across UI components during build
│   ├── check-links.mjs            # Verifies all external links in profile.ts & projects.ts return 2xx/3xx
│   └── process-images.mjs         # Generates thumb/medium/full WebP gallery & EXIF-stripped profile images
├── tests/e2e/smoke.spec.ts        # Full Playwright smoke tests at 1440x900 & 390x844
├── public/
│   ├── icon/                      # Dock & file icons (/128, /256, /512 WebP + /original backups)
│   ├── gallery/                   # Optimized WebP gallery tiers (/thumb, /medium, /full)
│   ├── profile/                   # EXIF-stripped profile portraits (profile-128, profile-512, profile-1200)
│   ├── wallpaper/                 # Optimized responsive desktop wallpaper assets
│   ├── resume/                    # Public resume PDF (Nafij-Islam-Resume.pdf)
│   ├── worklets/pcm-processor.js  # AudioWorklet downsampler for Gemini Live audio (protected)
│   ├── pdf.worker.min.mjs         # PDF.js worker served locally for in-OS Resume Viewer
│   ├── favicon.ico                # Site favicon (16x16, 32x32, 48x48 multi-res ICO)
│   ├── nafij-islam-og.png         # OpenGraph / Twitter preview image (1919x902)
│   └── robots.txt                 # Search crawler rules & sitemap reference
└── src/
    ├── app/
    │   ├── globals.css            # Centralized macOS design tokens, widget dimensions & scrollbars
    │   ├── layout.tsx             # Inter font, Viewport safe-area, root SEO metadata & JSON-LD graph
    │   ├── not-found.tsx          # Styled dark-theme 404 recovery page
    │   ├── page.tsx               # Server entry extracting sanitized About data + sr-only crawler <main>
    │   ├── sitemap.ts             # Dynamic sitemap for /, /projects, /about, /contact
    │   ├── about/ contact/ projects/  # Server-prerendered standalone pages with full metadata
    │   └── api/
    │       ├── chat/route.ts      # Streaming Gemini text chat route (protected)
    │       ├── voice-token/       # Gemini Live ephemeral token issuer (protected)
    │       └── weather/route.ts   # Cached MET Norway forecast API route
    ├── components/
    │   ├── apps/                  # Per-app modules lazy-loaded via next/dynamic (ssr: false)
    │   │   ├── about/             # Notes-style About app (`notes`)
    │   │   ├── assistant/         # iMessage-style Voice + Text AI Assistant (`messages`)
    │   │   ├── calendar/          # Day/Week/Month/Year Apple Calendar with timezone toggle (`calendar`)
    │   │   ├── clock/             # World Clock (Dhaka vs visitor time + 24h call overlap bar) (`clock`)
    │   │   ├── finder/            # Virtual Finder file browser with Space Quick Look (`finder`)
    │   │   ├── guide/             # Desktop navigation & Keyboard Shortcuts reference (`guide`)
    │   │   ├── mail/              # Mail compose contact window using Web3Forms (`mail`)
    │   │   ├── preview/           # Client Quick View executive summary & testimonials (`preview`)
    │   │   ├── projects/          # Portfolio grid, Photos Library, Favorites & lightbox viewer (`photos`)
    │   │   ├── resume/            # pdf.js in-OS Resume PDF Viewer (`resume`)
    │   │   ├── services/          # Launchpad 6-service grid + detail sheet (`launchpad`)
    │   │   ├── settings/          # System Settings: Appearance, Skills tab, Dock & About (`settings`)
    │   │   ├── skills/            # Searchable skill proficiency meters (`scaleX`)
    │   │   ├── spotify/           # External Spotify profile window (`spotify`)
    │   │   ├── terminal/          # Interactive zsh-like terminal (`help`, `cat resume`, `open`, `ai`)
    │   │   ├── trash/             # Live-work easter egg window (`trash`)
    │   │   └── weather/           # Apple Weather app with 24h, 7-day & metric cards (`weather`)
    │   ├── os/                    # app-registry.ts, file-icons.ts, AppIcons.tsx, WindowManager, Window,
    │   │                          # MenuBar (with Control Center), Dock, Desktop, DesktopWidgets, Notifications,
    │   │                          # SpotlightModal, GuidedTour, BootScreen, IOSShell, ClassicPortfolio
    │   ├── home/ & shared/        # Reusable Hero, Services, Projects, Reviews & Footer
    │   └── ui/                    # VoiceAssistant live WebSocket client & base toast/input primitives
    ├── data/
    │   ├── availability.ts        # Placeholder Dhaka working hours & days for Calendar & Clock
    │   ├── gallery.ts / .json     # Typed gallery photo inventory with blur placeholders
    │   ├── portfolio-info.json    # Complete server-side AI knowledge base (protected)
    │   ├── profile.ts             # Public bio, avatar/OG/resume URLs, social & contact metadata
    │   ├── projects.ts            # Portfolio & flagship project entries
    │   ├── services.ts            # Core & hero service definitions
    │   ├── skills.ts              # Categorized skill proficiency data
    │   └── testimonials.ts        # Verified client reviews
    ├── lib/
    │   ├── shared-clock.ts        # Single shared 1-second interval powering all OS clocks
    │   ├── timezone-utils.ts      # Zero-dependency Intl.DateTimeFormat projection utilities
    │   ├── weather-client.ts / weather-types.ts
    │   └── voice-* / supabase.ts
    └── store/
        └── os-store.ts            # Zustand OS window manager, settings & URL sync state
```

---

## Environment Variables

Configure these variables in `.env.local` (locally) and in **Vercel Project Settings -> Environment Variables** (never commit `.env.local` or print secret values):

| Variable Name | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (Voice AI) | Server-only API key used by `/api/voice-token` to mint short-lived Gemini Live ephemeral tokens |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes (Text Chat) | Server-only API key used by `/api/chat` (`@ai-sdk/google`) for streaming responses |
| `VOICE_ASSISTANT_ENABLED` | Optional | Server toggle (`"true"` / `"false"`) enabling or disabling token minting |
| `NEXT_PUBLIC_VOICE_ASSISTANT_ENABLED` | Optional | Client toggle (`"true"` / `"false"`) controlling Voice tab visibility (**requires redeploy on change**) |
| `VOICE_ALLOWED_ORIGINS` | Recommended | Comma-separated origins allowed to request voice tokens (e.g. `https://www.nafij.com,https://nafij.com`) |
| `VOICE_DAILY_LIMIT` | Optional | Maximum total voice sessions issued per UTC day across visitors (default `100`) |
| `UPSTASH_REDIS_REST_URL` | Optional | Upstash Redis REST endpoint for distributed serverless rate limiting & daily quota |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Upstash Redis REST auth token paired with `UPSTASH_REDIS_REST_URL` |
| `WEATHER_USER_AGENT` | Recommended | Unique identifying `User-Agent` sent to MET Norway `/api/weather` (e.g. `nafij.com your@email`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Optional Supabase URL for dynamic project overrides (**requires redeploy on change**) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Optional Supabase anon key paired with the URL above (**requires redeploy on change**) |

---

## How to Add Content

### Adding a Project
1. Save a screenshot into `public/` (e.g., `public/my-project.png`).
2. Add a `ProjectItem` entry to `src/data/projects.ts`. Set `liveUrl: "#"` if there is no active public link (`ProjectDetailView` shows `Private Demo` and avoids dead anchors).
3. Projects automatically update across the Projects App, Finder, Spotlight Search, `/projects`, Classic View, `/` SSR summary, and JSON-LD schema.

### Adding an OS App or Swapping App Icons
1. Add or update the app in `src/components/os/app-registry.ts` (single source of truth for icon paths; backups live in `/public/icon/original/`, WebP sizes in `/128`, `/256`, `/512`) and add default bounds to `DEFAULT_SIZES` in `src/store/os-store.ts`.
2. To replace any icon, drop the new image into `/public/icon/` and update its path solely inside `src/components/os/app-registry.ts` or `src/components/os/file-icons.ts`.
3. Create `src/components/apps/<app-id>/<AppName>App.tsx` using CSS token classes from `src/app/globals.css`, then wire `next/dynamic(..., { ssr: false })` inside `src/components/os/AppContent.tsx`.
4. Optionally register its deep-link slug in `DEEP_LINK_ALIAS` inside `src/components/os/Desktop.tsx` (`/?open=<appId>`).

### Adding Gallery Photos or Updating Resume
- **Gallery photos:** Put raw source photos in `public/gallery-images/`, run `node scripts/process-images.mjs` to strip EXIF/GPS and emit `thumb`/`medium`/`full` WebPs + `src/data/gallery.generated.json` (originals archive automatically to gitignored `/assets-source/`), then add `caption` or `collection` strings in `src/data/gallery.ts`.
- **Resume PDF:** Replace `public/resume/Nafij-Islam-Resume.pdf` (keeping the same filename cleanly preserves all download links, redirects, and the in-OS PDF Viewer).

---

## Scripts & Testing

```bash
# Development server (uses isolated .next-dev directory so builds don't collide)
npm run dev

# Static typecheck, color-token enforcement, lint, and external link verification
npx tsc --noEmit
npm run check:colors
npm run lint
npm run check:links

# Production build & local server
npm run build
npm run start

# End-to-end smoke suite (Desktop 1440x900 + Mobile 390x844 against next start)
npm run test:e2e
```

---

## Deploying to Vercel

1. **Framework Preset:** Next.js (`npm run build`, default `.next` output — do **not** set `output: "export"` because `/api/voice-token`, `/api/chat`, and `/api/weather` run on Node serverless functions).
2. Add all required and optional **Environment Variables** in Vercel Project Settings before promoting to production.
3. Whenever changing `NEXT_PUBLIC_*` variables, trigger a **new deployment** (`Redeploy`) so Next.js bakes updated values into the client bundle.
4. Keep `/assets-source/` out of deployments (`.gitignore` excludes it automatically).
