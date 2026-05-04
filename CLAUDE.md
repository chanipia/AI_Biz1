# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Unicorn Guard** (`unicorn-bridge-ai` in `package.json`) — an AI-based micro-SaaS that analyzes uploaded technical documents for EU AI Act compliance using Gemini 1.5 Pro. UI and AI prompts are in Korean. Target audience is Korea's "Unicorn Bridge" program (see `MASTER_GUIDE.md`, `TECH_INTRO.md`).

## Commands

```bash
npm run dev       # Vite dev server with HMR
npm run build     # Production build to dist/
npm run preview   # Preview built dist/
npm run lint      # ESLint (see caveat below)
```

There is no test framework configured. There is no `tsconfig.json` — TypeScript files are transpiled by Vite without type-checking; `tsc` is not part of the toolchain.

## Architecture

Single-page React 19 app, Vite 7 + Tailwind CSS 4 (via `@tailwindcss/postcss`). Three domains glued together in `src/App.tsx`:

- **UI** (`src/App.tsx`) — single monolithic component containing the dashboard, sidebar nav (`dashboard` / `reports` / `settings` tabs), file upload, and `AnalysisResultOverlay` that renders `riskScore`, `summary`, and the `checklist[]` returned by the AI.
- **AI** (`src/services/gemini.ts`) — `analyzeRegulationDoc(text)` sends a Korean-language prompt to `gemini-1.5-pro` and parses the response as JSON (stripping ` ```json ` fences). Schema the UI expects: `{ riskScore: number, tier?: string, summary: string, checklist: { item, desc, risk: 'High'|..., status: '위반'|... }[] }`. Any change to the prompt must keep this shape or `App.tsx` will break.
- **Backend** (`src/firebase/config.ts`) — exports `auth`, `db`, `storage` singletons. Wired up but not yet consumed by the UI; reports/auth flows are placeholders.

Entry chain: `index.html` → `src/main.tsx` → `src/App.tsx` → `./services/gemini`. Tailwind scans `index.html` and `src/**/*.{js,ts,jsx,tsx}`; the custom `primary-*` palette in `tailwind.config.js` is the emerald scale, used heavily as `bg-primary-600`, `text-primary-400`, etc. `glass-morphism` and `gradient-text` are project-defined classes in `src/index.css`.

### Duplicate root-level files — IMPORTANT

The repo has copies of source files at the project root that mirror `src/`:

- `App.tsx`, `main.tsx`, `index.css` — identical to their `src/` counterparts
- `gemini.ts` — identical to `src/services/gemini.ts`
- `config.ts` — identical to `src/firebase/config.ts`
- `App.jsx`, `main.jsx`, `App.css` — leftover Vite scaffolding template (the "count is {count}" demo)

**Only the files under `src/` are loaded at runtime** (`index.html` references `/src/main.tsx`). Edits to the root copies have no effect on the running app. When modifying source, edit the `src/` version; treat the root duplicates as stale unless explicitly asked to reconcile or delete them.

### Known gaps

- File upload in `App.tsx` uses a hard-coded Korean `mockText` — `pdfjs-dist` is a dependency but PDF text extraction is not wired up. The accepted MIME list (`.pdf,.txt,.docx`) is misleading until that's implemented.
- The "정식 PDF 리포트 다운로드" button in `AnalysisResultOverlay` is not wired.
- `reports` and `settings` tabs render nothing (the dashboard branch is the only `activeTab` case implemented).
- The `RecentReports` list is hard-coded mock data, not from Firestore.

## Conventions

- **Secrets via `import.meta.env.VITE_*`**: see `.env.example`. Both `gemini.ts` and `firebase/config.ts` fall back to placeholder strings (`"your-api-key"`) if env vars are missing — code will load but API calls will fail at runtime, not at build.
- **Lint scope**: `eslint.config.js` only matches `**/*.{js,jsx}`, so `npm run lint` does **not** check the active `.tsx` files. Don't assume lint covers your TS edits.
- **Styling**: prefer Tailwind utility classes inline (the existing code uses long class strings rather than extracting components). Custom effects go through `glass-morphism` / `gradient-text` in `src/index.css`.
- **Language**: user-facing strings, AI prompts, and many comments are in Korean — preserve that when editing UI copy or the Gemini prompt.

## Git workflow for this session

Active branch: `claude/add-claude-documentation-3vBnA`. Develop, commit, and push to this branch. After pushing, open a draft PR against `chanipia/ai_biz1` if one doesn't exist.
