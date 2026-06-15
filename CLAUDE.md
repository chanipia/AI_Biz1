# CLAUDE.md

Guidance for AI assistants (and humans) working in this repository.

## Project overview

**Unicorn Guard** (npm package name `unicorn-bridge-ai`) is an AI-powered micro-SaaS
prototype that audits an organization's AI-service documentation for regulatory
compliance (primarily the **EU AI Act**). A user uploads a document; Google's
**Gemini** model analyzes it and returns a risk score, an executive summary, and a
checklist of potential violations, which the UI renders in a dashboard.

The product is positioned as a submission for Korea's "2026 Unicorn Bridge" program,
so most user-facing copy and the supporting docs (`MASTER_GUIDE.md`, `TECH_INTRO.md`)
are written in **Korean**. Keep UI strings in Korean unless asked otherwise.

This is an early-stage prototype: there is no backend wired up yet, no tests, no
authentication flow, and the analysis input is currently mocked (see below).

## Tech stack

- **Framework**: React 19 + Vite 7 (ES modules, `"type": "module"`)
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/postcss`) + custom CSS utilities
- **Animation / icons**: `framer-motion`, `lucide-react`
- **AI**: `@google/generative-ai` — model `gemini-1.5-pro`
- **Backend SDK**: `firebase` (Auth, Firestore, Storage) — initialized but not yet used in the UI
- **Routing / PDF**: `react-router-dom`, `pdfjs-dist` — declared as deps but **not yet wired in**
- **Lint**: ESLint 9 (flat config)
- **Language**: Mixed `.jsx`/`.tsx`. TypeScript files are transpiled by Vite/esbuild;
  there is **no `tsconfig.json` and no type-checking step** — `.tsx`/`.ts` are used for
  syntax only, not type safety.

## Commands

```bash
npm install        # install dependencies
npm run dev        # start Vite dev server (HMR)
npm run build      # production build to dist/
npm run preview    # preview the production build
npm run lint       # run ESLint (note: only lints **/*.{js,jsx}, see Conventions)
```

There is **no test command** and no CI configured.

## Architecture & entry points

The live application is everything under **`src/`**. The HTML entry
(`index.html`) loads `/src/main.tsx`, which mounts `src/App.tsx`.

```
index.html              → loads /src/main.tsx
src/main.tsx            → React root, renders <App/>
src/App.tsx             → entire UI: dashboard, file upload, analysis overlay (single file)
src/services/gemini.ts  → analyzeRegulationDoc(): calls Gemini, parses JSON from the response
src/firebase/config.ts  → Firebase init; exports { auth, db, storage } + default app
src/index.css           → Tailwind directives + .glass-morphism / .gradient-text helpers
src/App.css, src/assets → CRA/Vite starter leftovers (not used by App.tsx)
```

Data flow: `App.tsx → handleFileUpload → analyzeRegulationDoc(text) → Gemini → JSON
{ checklist, riskScore, summary } → AnalysisResultOverlay`.

### ⚠️ Duplicate root-level files (important)

Several files exist as **byte-identical copies at the repo root**: `App.tsx`,
`gemini.ts`, `config.ts`, `main.tsx`, `main.jsx`, `App.jsx`, `App.css`, `index.css`.
These root copies are **stale leftovers and are NOT part of the build** — Vite only
serves `src/`. **Always edit the versions under `src/`.** If you change app behavior,
edit `src/App.tsx`, `src/services/gemini.ts`, etc., not the root duplicates. Consider
proposing deletion of the root duplicates if doing cleanup.

## Conventions

- **Source of truth is `src/`** — never edit the root-level duplicate files (see above).
- **Component style**: function components with hooks. `App.tsx` keeps small presentational
  components (`StatCard`, `NavItem`, `AnalysisResultOverlay`, `RecentReports`) co-located in
  the same file. Follow that pattern for small UI additions rather than over-splitting.
- **Styling**: Tailwind utility classes inline. Brand color is the `primary` (emerald)
  palette defined in `tailwind.config.js`; the dark green `#022c22` is the app background.
  Reuse the `.glass-morphism` class for card surfaces.
- **Indentation**: `src/App.tsx` and the `.tsx`/`.ts` files use **4 spaces**; the Vite
  starter `.jsx` files use 2 spaces. Match the file you're editing.
- **ESLint caveat**: the flat config in `eslint.config.js` only targets `**/*.{js,jsx}`,
  so the actual app code in `.tsx`/`.ts` is **not linted**. Don't assume `npm run lint`
  validated your TS changes.
- **Korean UI**: keep user-facing strings and code comments consistent with the existing
  Korean copy unless the task says otherwise.

## Configuration & secrets

Environment variables are read via Vite's `import.meta.env` and **must be prefixed with
`VITE_`** to be exposed to the client. Copy `.env.example` to `.env` (or `.env.local`,
which is gitignored) and fill in:

```
VITE_GEMINI_API_KEY=...
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Both `gemini.ts` and `firebase/config.ts` fall back to placeholder strings when the env
vars are missing, so the app boots without keys but AI calls will fail at runtime.

⚠️ Vite `VITE_`-prefixed vars are bundled into the **client** and are publicly visible.
Do not put truly secret keys here for a production deployment — move Gemini calls behind a
backend/Cloud Function before shipping.

## Known gaps / good follow-up work

- **Mocked analysis input**: `handleFileUpload` in `src/App.tsx` ignores the uploaded
  file's contents and sends a hard-coded `mockText` to Gemini. Real PDF text extraction
  (the `pdfjs-dist` dependency) is not yet implemented.
- **Firebase** is initialized but not consumed — no auth, persistence, or storage wired up.
- **`react-router-dom`** is installed but the app uses local `useState` tab switching, not routes.
- **No type checking, no tests, no CI.**
- Root-level duplicate files should be removed (see Architecture section).

## Reference docs in this repo

- `README.md` — default Vite + React template readme (not project-specific).
- `MASTER_GUIDE.md` — Korean; high-level project status and roadmap.
- `TECH_INTRO.md` — Korean; technical pitch / positioning document for the Unicorn Bridge submission.
