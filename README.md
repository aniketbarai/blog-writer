# BlogWriter — AI SEO Blog Writer

A full-stack, approval-based AI SEO content workspace built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, TipTap, MongoDB/Mongoose, NextAuth, and OpenRouter.

## What is implemented

- Responsive marketing, authentication, dashboard, blog list, website projects, generation history, settings, and blog workspace screens.
- User registration/login with secure password hashes and user-owned API resources.
- Stage 1 blog brief with primary/commercial keywords and independent frequencies.
- Public website analysis with robots.txt, sitemap discovery, bounded crawling, SSRF protections, and discovered internal URLs.
- Stage-specific OpenRouter prompts and structured JSON validation for outlines, articles, CTAs, links, metadata, humanization, and proofreading.
- Explicit outline and link approvals, immutable approved outline snapshots, CTA placement, article autosave, and downstream invalidation.
- Deterministic word count, whole-phrase keyword counts, article structure checks, hyperlink checks, metadata checks, and final validation reports.
- TipTap rich-text editing, live SEO panel, rich-text/HTML clipboard actions, and HTML/Markdown/DOCX/TXT exports.
- Durable generation job records, idempotent article generation, rate limiting, and a secured worker endpoint.

## Quick start

1. Copy `.env.example` to `.env.local` and fill in the values. Do not commit `.env` files.
2. Install dependencies: `npm install` (use `npm install --legacy-peer-deps` if your npm version encounters the peer-resolution issue seen with the initial dependency set).
3. Run `npm run dev` and open the local URL printed by Next.js.
4. Create an account, then create a blog. MongoDB and OpenRouter must be configured for real data generation.

The application deliberately does not substitute hardcoded blogs or fake AI output when credentials are missing. Protected APIs return a configuration error until the required server environment is present.

## Scripts

- `npm run dev` — Next.js development server bound to `0.0.0.0`.
- `npm run build` — production build.
- `npm run start` — production server.
- `npm run typecheck` — TypeScript checks.
- `npm run lint` — ESLint.
- `npm test` — Vitest unit tests.

## Workflow

The nine user-facing stages are Blog Information, Website Analysis, H2 Outline, Full Article, CTA, Links, Metadata, Humanization & Proofreading, and Final Validation. Humanization and proofreading are separate mandatory sub-steps within Stage 8. Outline and each link require explicit approval. A blog is completed only when final validation passes.

## Background jobs

`POST /api/blogs/:id/jobs` queues a stage and returns a job ID. `GET /api/jobs/:id` lets the owner poll it. A worker must call `POST /api/jobs/process` with the `x-worker-secret` header matching `JOB_WORKER_SECRET`; it processes one due job per request. See `DEPLOYMENT.md` for scheduler setup.

## Verification

The repository includes unit tests for deterministic SEO, rendering, link, metadata, and SSRF behavior. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` before deployment. Real MongoDB/OpenRouter end-to-end tests require the corresponding credentials and a controlled public test website; they are not simulated with production dummy data.

See the other documentation files for schema, API, prompt, environment, and deployment details.
