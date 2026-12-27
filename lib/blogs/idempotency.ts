import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { GenerationJob } from "@/models/GenerationJob";
import { ApiError } from "@/lib/api-error";

export async function withIdempotency<T extends Record<string, unknown>>({ userId, blogId, stage, key, operation }: { userId: Types.ObjectId; blogId: Types.ObjectId; stage: string; key?: string | null; operation: () => Promise<T> }): Promise<T> {
  if (!key) return operation();
  if (key.length > 200) throw new ApiError(400, "Idempotency key is too long", "VALIDATION_ERROR");
  await connectDB();
  const existing = await GenerationJob.findOne({ userId, idempotencyKey: key });
  if (existing) {
    if (existing.status === "completed" && existing.result?.data) return existing.result.data as T;
    throw new ApiError(409, "An identical generation request is already in progress or failed. Use a new idempotency key to retry.", "IDEMPOTENCY_CONFLICT");
  }
  const job = await GenerationJob.create({ userId, blogId, generationStage: stage, idempotencyKey: key, status: "processing", startedAt: new Date(), payload: { source: "article-generate" } });
  try {
    const data = await operation();
    job.status = "completed";
    job.completedAt = new Date();
    job.result = { data };
    await job.save();
    return data;
  } catch (error) {
    job.status = "failed";
    job.errorMessage = error instanceof Error ? error.message : "Generation failed";
    job.completedAt = new Date();
    await job.save();
    throw error;
  }
}
