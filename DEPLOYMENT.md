# Deployment

## Vercel

1. Push the repository and import it into Vercel.
2. Add every required value from `.env.example` to the project environment variables. Keep OpenRouter and MongoDB values server-only.
3. Set `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to the production HTTPS origin.
4. Configure MongoDB Atlas network access for the deployment/worker environment.
5. Run the production build and smoke-test registration, login, blog creation, and protected APIs.

## Background worker

The normal generation routes provide immediate synchronous processing. For queued jobs, run a scheduler/worker that sends `POST /api/jobs/process` with header `x-worker-secret: ${JOB_WORKER_SECRET}`. Each request processes one due job. Use a hosted worker/container or scheduler that can set this header; do not place the secret in a public URL or client bundle.

For multiple application instances, use a shared rate-limit store in front of the default in-memory limiter if strict distributed rate limiting is required. MongoDB remains the source of truth for jobs, blogs, approvals, and generation history.

## Production checks

Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Test real OpenRouter calls only with configured credentials. Verify cross-user ownership, private-IP crawler rejection, link verification, failed-validation behavior, exports, and mobile navigation before release.
