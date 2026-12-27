# Environment Setup

Copy `.env.example` to `.env.local` and provide values locally. Never commit `.env`, `.env.local`, or other secret files.

## Required

- `MONGODB_URI` — MongoDB Atlas connection string.
- `OPENROUTER_API_KEY` — server-side OpenRouter key.
- `NEXTAUTH_SECRET` — strong random NextAuth secret.
- `NEXTAUTH_URL` — canonical application URL in production.
- `NEXT_PUBLIC_APP_URL` — public application URL used for metadata/headers.
- `JOB_WORKER_SECRET` — separate random secret for the background worker endpoint.

## Optional

- `OPENROUTER_BASE_URL` defaults to `https://openrouter.ai/api/v1`.
- `OPENROUTER_MODEL` sets the default model.
- Stage-specific `OPENROUTER_MODEL_*` variables override the default per stage.

## Local development

Use a MongoDB database dedicated to development and a controlled public test website. Do not point the crawler at localhost, private networks, authenticated pages, or restricted addresses; the safe request layer intentionally rejects them.

## Verification

The Settings page shows only boolean configuration readiness. It never displays secret values. Real AI and database tests require these credentials; unit tests do not need them.
