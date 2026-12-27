import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { enqueueGeneration } from "@/lib/blogs/job-service";
import { apiErrorResponse, ok, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const input = await readJson(request, z.object({ stage: z.enum(["outline", "article", "cta", "links", "metadata", "humanize", "proofread"]), idempotencyKey: z.string().min(8).max(200).optional() }));
    const job = await enqueueGeneration(user, id, input.stage, input.idempotencyKey);
    return ok({ id: job._id.toString(), status: job.status, generationStage: job.generationStage, idempotencyKey: job.idempotencyKey }, 202);
  } catch (error) { return apiErrorResponse(error); }
}
