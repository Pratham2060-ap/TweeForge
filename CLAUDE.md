# CLAUDE.md

Project context for Claude Code. This file is auto-loaded every session — keep it lean and current.

## What this is
`tweetforge` — a **personal, single-user, local-first** web app. A stripped-down clone of TweetHunter's *Grow* tier, built so the owner isn't paying $49/mo. It runs for one person (the owner) on their own machine/browser.

## Non-negotiable constraints
- **No backend. No server. No auth. No database server.** Everything runs client-side.
- **Bring-your-own-key.** The user's AI API key lives in `localStorage`. AI calls go straight from the browser to the provider.
- **Anthropic calls use the header** `anthropic-dangerous-direct-browser-access: true`. (This is intentional and acceptable — it's the owner's own key on their own device.)
- **No X/Twitter API.** "Publishing" opens the X web intent (`https://twitter.com/intent/tweet?text=...`) in a new tab. There is no programmatic posting and no cron.
- **All AI prompt text lives in `src/lib/prompts.ts`.** Never inline prompt strings in components.
- Models must return **strict JSON**; always `JSON.parse` inside try/catch and handle failure gracefully.

## Stack
- Vite + React + TypeScript (strict) + Tailwind
- Dexie (IndexedDB) for persistence
- No state library beyond React hooks unless a feature clearly needs one

## The four features
1. **AI Writer** (`src/features/writer/`) — Write / Rewrite / Finish / Thread. Real AI. Outputs 3 variations (or a thread). Save to drafts or send to scheduler.
2. **Scheduler** (`src/features/scheduler/`) — local queue + weekly calendar. Add-to-queue auto-slots into the user's preferred times. Reschedule/skip/delete. "Publish" = X intent + mark posted. Optional Notification API reminder. No real posting.
3. **Inspiration** (`src/features/inspiration/`) — seeded `src/data/inspiration.seed.json` of tweet *formats* (not scraped real tweets). Filter by category; "Use template" → Writer; "Generate 5 like this" → AI.
4. **Predictor** (`src/features/predictor/`) — LLM rubric score 0–100 + breakdown + two concrete fixes. Available wherever a draft is shown.

## Data model
```ts
type Draft         = { id: string; text: string; createdAt: number; source: 'writer'|'rewrite'|'inspiration' }
type ScheduledPost = { id: string; text: string; scheduledFor: number; status: 'queued'|'posted'|'skipped'; thread?: string[] }
type Inspiration   = { id: string; category: string; format: string; template: string; example: string }
type Prediction    = { score: number; breakdown: Record<string, number>; fixes: string[] }
type Settings      = { apiKey: string; provider: 'anthropic'|'openai'; model: string; voiceExamples: string[]; niche: string; preferredTimes: string[] }
```

## File map
```
src/
  lib/       db.ts (Dexie), ai.ts (provider-agnostic client), prompts.ts (all prompt logic)
  features/  writer/ scheduler/ inspiration/ predictor/
  data/      inspiration.seed.json
  components/ shared UI (Button, Card, Modal, ...)
  App.tsx    tabbed shell + Settings panel
```

## Conventions
- Prefer small, single-purpose components and pure helper functions.
- Keep AI provider differences behind one interface in `ai.ts` (`generate(system, user)`), so features never know which provider is active.
- Tailwind for all styling; dark theme by default.
- Persist through typed Dexie tables only — no ad-hoc `localStorage` except the API key/settings.

## Do NOT build (out of scope — do not add without being asked)
- Authentication, accounts, billing, multi-user
- Real X API posting, auto-DM, auto-retweet, auto-plug
- Any scraped tweet dataset (ToS + cost). Inspiration is original/seeded only.
- A server, edge functions, or a hosted DB

## Working style (keeps sessions cheap)
- One feature per session; commit, then `/clear`.
- Plan before writing (Shift+Tab) for anything non-trivial.
- Edit named files with scoped changes; don't refactor working code unprompted.

## Commands
```
npm run dev      # local dev
npm run build    # static build (deploy to Cloudflare Pages / Vercel, or ignore and run local)
```
