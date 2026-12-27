# Project Architecture

## Application boundaries

The repository is a single Next.js App Router application. Route groups separate the marketing site and authenticated dashboard. Route Handlers under `app/api` are the only browser-facing backend entry points. Business logic lives in `lib` and Mongoose models live in `models`.

### Request flow

Browser UI → Route Handler → authentication and ownership check → Zod input validation → domain service → MongoDB / safe crawler / server-only OpenRouter client → sanitized persisted result → consistent JSON response.

### Main modules

- `app/(dashboard)`: dashboard shell and workspace routes.
- `components/layout`: responsive sidebar and top navigation.
- `components/blog`, `components/editor`: workflow, outline, TipTap, SEO, links, metadata, and validation UI.
- `lib/blogs`: blog, outline, article, CTA, link, metadata, processing, validation, job, and idempotency services.
- `lib/ai`: OpenRouter client, model configuration, prompts, and AI response validators.
- `lib/crawling`: DNS-pinned safe requests, robots handling, and bounded website analysis.
- `lib/seo`: text metrics, sanitization, article rendering, slugs, and client text extraction.
- `lib/exports`: HTML, Markdown, TXT, and DOCX generation.
- `models`: User, Website, Blog, GenerationLog, and GenerationJob.

## Article representation

The saved article has a sanitized HTML representation and a structured block representation. HTML is the editing and AI-processing boundary; structured blocks preserve headings, paragraphs, lists, CTA markers, and inline hyperlink markup for downstream processing. Word counts and keyword counts are always derived from visible article text, never from AI-reported metadata.

The CTA is a paragraph with a preserved `data-cta` attribute immediately before the first H2. TipTap preserves that attribute and paragraph IDs so autosave does not silently remove workflow markers.

## Security boundaries

OpenRouter keys and MongoDB credentials are server-only environment values. Every protected Route Handler calls `requireUser`; blog and website queries include the authenticated user ID. Generated HTML is sanitized before storage and export. Crawler requests pin validated public DNS answers, revalidate redirects, enforce robots rules, and impose timeout/size/depth/page limits.

## Background execution

GenerationJob records provide durable queue state. The normal UI uses synchronous Route Handlers for immediate feedback; clients can enqueue long stages through `/api/blogs/:id/jobs` and poll `/api/jobs/:id`. A separately scheduled worker calls `/api/jobs/process` with a shared secret. Article generation also accepts an `Idempotency-Key` header for duplicate-request protection.
