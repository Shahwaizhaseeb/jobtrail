# JobTrail

**An AI-powered job application tracker.** Track every application on a drag-and-drop kanban board, see your pipeline metrics at a glance, and let Claude score your fit, rewrite your resume bullets and draft a cover letter for each posting.

**[Live demo →](https://jobtrail-production-34955e08.up.railway.app)**

![JobTrail board](docs/screenshot.png)

## Features

- **Kanban pipeline**: Wishlist → Applied → Interviewing → Offer / Rejected, with drag-and-drop between stages and optimistic UI updates.
- **Pipeline analytics**: response rate, interview rate, active applications and weekly application volume, plus a live stage breakdown bar.
- **AI fit analysis**: compares your resume with the job description and returns a 0–100 match score, the skills you already show, the gaps to address and interview prep tips.
- **Resume tailoring**: rewrites your real experience into 4–6 bullets that mirror the posting's language, and never invents experience (it uses `[X%]` placeholders where a metric is missing).
- **Cover letter drafts**: a specific, editable letter per application, saved alongside it.
- **Search** across company, role, location and notes.
- **Local-first**: everything is stored in a local SQLite database; your resume is sent to the AI only when you run an analysis.

## Tech stack

| Layer      | Choice                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Route Handlers), React 19, TypeScript                                        |
| Styling    | Tailwind CSS v4                                                                                      |
| Database   | SQLite via Node's built-in `node:sqlite` driver (no ORM, no native build step)                       |
| AI         | Claude (`claude-opus-5-5`) through the official Anthropic TypeScript SDK                             |
| Validation | Zod schemas → **structured outputs**, so the model's JSON is schema-checked before it reaches the UI |

### Engineering notes

- **Typed, schema-validated LLM output.** The fit analysis uses `messages.parse` with a Zod schema (`src/lib/ai.ts`), so the UI never has to parse free-form text.
- **Graceful failure.** Typed SDK errors (auth, rate limit, API) map to clear messages in the UI; refusals are checked explicitly and the server-side model fallback is enabled.
- **Grounded prompting.** The system prompt forbids inventing employers, metrics or skills: a common failure of AI resume tools.
- **Thin REST API.** `GET/POST /api/applications`, `PATCH/DELETE /api/applications/:id`, `GET/PUT /api/profile`, `POST /api/ai/analyze`, `POST /api/ai/cover-letter`.

## Getting started

Requires Node.js 22.13+ (for `node:sqlite`).

```bash
npm install
cp .env.example .env.local   # then add your Anthropic API key
npm run dev
```

Open http://localhost:3000. The board is seeded with a few demo applications; delete them whenever you like. Click **My resume** to paste your resume, open any application, paste its job description and switch to **AI Assistant**.

Data lives in `data/jobtrail.db` (git-ignored). Delete that file to start fresh.

## Public demo mode

When `ADMIN_PASSWORD` is set, JobTrail runs as a portfolio-safe public site:

- **Visitors** get a sample board (including a pre-generated AI analysis on the Stripe card). They can drag cards around, but nothing is saved, and they never see your real data.
- **The owner** signs in with the password (HMAC-signed, httpOnly session cookie) to see the real board and run the AI. Every write, resume and AI endpoint checks the session on the server, so visitors can't spend your API credits.

## Deploy to Railway

Railway's persistent volumes let the SQLite database survive redeploys.

```bash
npx @railway/cli login
npx @railway/cli init                       # create a project
npx @railway/cli up                         # first deploy creates the service
npx @railway/cli volume add --mount-path /data
npx @railway/cli variables --set DATA_DIR=/data --set ADMIN_PASSWORD=... --set ANTHROPIC_API_KEY=...
npx @railway/cli domain                     # get a public URL
```

## Project structure

```
src/
  app/
    page.tsx                  # renders the dashboard
    api/applications/         # CRUD route handlers
    api/profile/              # saved resume
    api/ai/analyze/           # fit analysis (structured output)
    api/ai/cover-letter/      # cover letter draft
  components/
    Dashboard.tsx             # header, stats, pipeline bar, kanban board
    ApplicationDrawer.tsx     # details form + AI assistant panel
    ResumeModal.tsx
    ui.tsx                    # avatars, score ring, badges
  lib/
    db.ts                     # SQLite schema, queries, demo seed
    ai.ts                     # Claude prompts and calls
    types.ts
```

## Roadmap ideas

- Auth + Postgres for multi-user hosting
- Import a job posting from its URL
- Follow-up reminders for stale applications
- Export the pipeline to CSV
