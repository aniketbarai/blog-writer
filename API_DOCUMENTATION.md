# API Documentation

All protected endpoints require a NextAuth session. Inputs are validated with Zod. Errors use `{ "error": string, "code": string, "details"?: unknown }`; successful data responses use `{ "data": ... }`.

## Authentication and account

- `POST /api/auth/register` — register with name, email, and password.
- `GET|POST /api/auth/[...nextauth]` — NextAuth handlers.
- `GET|PATCH /api/settings` — read account/configuration status or update the user name.
- `GET /api/dashboard` — user-scoped statistics and recent blogs.
- `GET /api/history` — generation logs for the authenticated user.

## Websites and blogs

- `POST /api/websites/analyze` — body `{ websiteUrl }`; performs bounded analysis.
- `GET /api/websites` — list owned websites.
- `POST /api/blogs` — create a brief with title, website URL, keyword objects `{ keyword, requiredCount }`, and instructions.
- `GET /api/blogs?search=&status=` — list/filter owned blogs.
- `GET|PATCH|DELETE /api/blogs/:id` — read, edit, or delete an owned blog.
- `POST /api/blogs/:id/duplicate` — create a fresh draft brief.

## Workflow

- `POST /api/blogs/:id/outline/generate`
- `PATCH /api/blogs/:id/outline`
- `POST /api/blogs/:id/outline/approve` — body `{ headings }`; 7–8 unique headings required.
- `POST /api/blogs/:id/article/generate` — accepts optional `Idempotency-Key` header.
- `PATCH /api/blogs/:id/article` — body `{ articleHtml }`; sanitizes and autosaves.
- `POST /api/blogs/:id/cta/generate`
- `PATCH /api/blogs/:id/cta` — body `{ text }`.
- `POST /api/blogs/:id/links/suggest`
- `POST /api/blogs/:id/links/approve` — approve/reject and optionally change URL, anchor, title, or paragraph ID.
- `POST /api/blogs/:id/links/validate`
- `POST /api/blogs/:id/metadata/generate`
- `PATCH /api/blogs/:id/metadata`
- `POST /api/blogs/:id/humanize`
- `POST /api/blogs/:id/proofread`
- `POST /api/blogs/:id/validate`
- `POST /api/blogs/:id/export` — body `{ format: "html" | "markdown" | "docx" | "txt" }`.

## Background jobs

- `POST /api/blogs/:id/jobs` — body `{ stage, idempotencyKey? }`; returns `202` and a job ID.
- `GET /api/jobs/:id` — owner-only job status.
- `POST /api/jobs/process` — worker-only; requires `x-worker-secret` matching `JOB_WORKER_SECRET`; processes one due job.

Every blog route verifies ownership. AI and crawling routes have additional rate limits and timeouts.
