# JobTrail

[![CI](https://github.com/Shahwaizhaseeb/jobtrail/actions/workflows/ci.yml/badge.svg)](https://github.com/Shahwaizhaseeb/jobtrail/actions/workflows/ci.yml)

An AI-assisted job application tracker. Paste a job posting and Claude fills in the details; drag applications through a kanban pipeline; get a resume-fit score, tailored resume bullets and a streamed cover letter for every role.

**[Live demo →](https://jobtrail-production-34955e08.up.railway.app)** (sample data, read-only)

![JobTrail board](docs/screenshot.png)

## Features

- **Smart import.** Paste a posting, or a link to one, and Claude extracts the company, role, location, salary and a cleaned-up description for you to review before saving.
- **Kanban pipeline.** Wishlist → Applied → Interviewing → Offer / Rejected, with drag-and-drop and optimistic updates.
- **Pipeline analytics.** Response rate, interview rate, weekly volume and a live stage breakdown.
- **Follow-up nudges.** Applications with no reply for 7+ days are flagged on the board and counted in the stats.
- **Resume fit analysis.** A 0–100 match score, matched skills, gaps, tailored bullets and interview prep, grounded in your actual resume (it uses `[X%]` placeholders rather than inventing metrics).
- **Streamed cover letters** that appear as they're written and are saved for later.
- **Public demo mode.** Visitors see sample data; the owner signs in for real data and AI.

## Architecture

```
Browser ── typed API client (lib/api.ts) ──▶ Next.js Route Handlers ──▶ SQLite (node:sqlite)
                                                  │
                     Zod schemas (lib/schemas.ts) │ validate every request body
                                                  ▼
                                      Claude API (lib/ai.ts)
                     structured outputs · streaming · server-side web fetch
```

- **One schema, three uses.** `lib/schemas.ts` defines each shape once with Zod. The server validates request bodies with it, the form validates with it before submitting, and Claude's structured output is constrained by it, so the UI never parses free-form model text.
- **Thin route handlers.** Each handler is a few lines: `assertOwner()`, `parseBody(request, Schema)`, a data call. A shared `handler()` wrapper turns `HttpError`s into JSON responses and logs anything unexpected.
- **No SSRF surface.** Job links are fetched by Claude's server-side `web_fetch` tool, never by this server.
- **Auth that fails closed.** A single owner password; sessions are HMAC-signed, httpOnly cookies derived from it (changing the password signs everyone out). Sign-in is rate-limited, and a production deploy without a password is demo-only rather than open.
- **Pure, tested core.** Stats, follow-up rules, validation, session tokens and the data layer are plain functions with unit tests. UI state lives in one hook (`useBoard`), so components only render.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · SQLite via Node's built-in `node:sqlite` · Zod · Anthropic SDK (`claude-opus-5-5`) · Vitest · Prettier · GitHub Actions · Railway

## Getting started

Requires Node.js 22.13+.

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY to use the AI features
npm run dev                   # http://localhost:3000
```

Locally (no `ADMIN_PASSWORD`) you're always the owner. Data lives in `data/jobtrail.db` (git-ignored).

| Script           | What it does                                           |
| ---------------- | ------------------------------------------------------ |
| `npm run dev`    | Dev server                                             |
| `npm test`       | Unit tests (Vitest)                                    |
| `npm run check`  | Lint, typecheck, format check and tests (what CI runs) |
| `npm run format` | Format with Prettier                                   |

## Configuration

| Variable            | Purpose                                                               |
| ------------------- | --------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | Enables the AI features                                               |
| `ADMIN_PASSWORD`    | Turns on demo mode for visitors; the owner signs in with this         |
| `DATA_DIR`          | Where the SQLite file lives (on Railway: the mounted volume, `/data`) |

## Deploying to Railway

A Railway volume keeps the SQLite database across deploys.

```bash
npx @railway/cli login
npx @railway/cli init
npx @railway/cli add --service jobtrail --variables "DATA_DIR=/data"
npx @railway/cli volume add --mount-path /data
npx @railway/cli variables --set ADMIN_PASSWORD=... --set ANTHROPIC_API_KEY=...
npx @railway/cli up
npx @railway/cli domain
```

## Project structure

```
src/
  app/api/            route handlers: applications, profile, auth, ai/{import,analyze,cover-letter}
  components/         Header, StatsOverview, Board, drawer/, modals/, ui primitives
  hooks/useBoard.ts   board state, optimistic moves, auth
  lib/
    schemas.ts        Zod schemas + types (shared client/server)
    db.ts             SQLite data layer
    ai.ts             Claude prompts and calls
    auth.ts           cookie sessions   ·  session.ts  pure token + rate-limit logic
    http.ts           handler wrapper, body parsing, errors
    stats.ts          pipeline stats and follow-up rules
    api.ts            typed browser client
    demo.ts           sample data for visitors
```
