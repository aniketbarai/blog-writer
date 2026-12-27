import { processNextGenerationJob } from "@/lib/blogs/job-service";
import { apiErrorResponse, ok } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const configuredSecret = process.env.JOB_WORKER_SECRET;
    if (!configuredSecret) throw new ApiError(503, "JOB_WORKER_SECRET is not configured", "CONFIGURATION_ERROR");
    if (request.headers.get("x-worker-secret") !== configuredSecret) throw new ApiError(401, "Worker authentication required", "UNAUTHENTICATED");
    const result = await processNextGenerationJob();
    return ok(result ? { queued: true, jobId: result.job._id.toString(), status: result.job.status } : { queued: false });
  } catch (error) { return apiErrorResponse(error); }
}
