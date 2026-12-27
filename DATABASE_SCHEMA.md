# Database Schema

MongoDB is accessed through Mongoose. All user-facing blog and website queries are scoped by `userId`.

## User

- `name`: string, required.
- `email`: string, required, lowercase, unique.
- `passwordHash`: string, hidden by default; bcrypt hash for credentials authentication.
- `providerId`: optional authentication provider identifier.
- `createdAt`, `updatedAt`: timestamps.

Indexes: unique email.

## Website

- `userId`: ObjectId reference to User.
- `websiteUrl`, `domain`: normalized public website identity.
- `websiteTitle`: extracted title.
- `discoveredBlogUrls`: verified same-site article URLs discovered during analysis.
- `discoveredPages`: URL, title, description, headings, and page kind.
- `sitemapUrls`, `robotsTxt`: crawl discovery artifacts.
- `businessContext`: extracted title, description, headings, and text excerpt.
- `analysisStatus`: not-started, in-progress, completed, or failed.
- `lastAnalyzedAt`, `crawlErrors`, timestamps.

Indexes: unique `(userId, domain)` and user/creation time.

## Blog

- Ownership: `userId`, `websiteId`.
- Brief: `title`, `primaryKeywords`, `commercialKeywords`, `keywordRequirements`, `additionalInstructions`.
- Outline: `generatedOutline`, `approvedOutline` with headings, approval timestamp, and snapshot hash.
- Article: `articleContent`, sanitized `articleHtml`, `wordCount`, `cta`.
- Links: `internalLinks`, `externalLinks`, each with suggestion/approval/insertion state and anchor metadata.
- SEO: `slug`, `metaTitle`, `metaDescription`.
- Processing: `humanizationStatus`, `proofreadingStatus`, `validationReport`.
- Workflow: `workflowStage`, per-stage `stageStatuses`, overall `status`, timestamps.

Indexes: user/creation, user/status/update, and website/creation.

## GenerationLog

Stores `userId`, `blogId`, `generationStage`, `model`, input/output summaries, token usage, estimated cost when available, status, error message, and timestamps. API keys are never stored.

Indexes: user/blog/stage and blog/creation time.

## GenerationJob

Stores durable queue state: `userId`, `blogId`, `generationStage`, unique `idempotencyKey`, `status`, payload/result, attempts, error message, availability and completion timestamps.

Indexes: unique `(userId, idempotencyKey)`, due-job processing, and blog history.
