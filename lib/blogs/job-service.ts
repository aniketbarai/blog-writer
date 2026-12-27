import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { GenerationJob } from "@/models/GenerationJob";
import { Blog } from "@/models/Blog";
import { User } from "@/models/User";
import { ApiError } from "@/lib/api-error";
import type { AuthenticatedUser } from "@/lib/auth";
import { generateOutline } from "./outline-service";
import { generateArticle, generateCTA } from "./article-service";
import { suggestLinks } from "./link-service";
import { generateMetadata } from "./metadata-service";
import { processArticle } from "./processing-service";

const stages = ["outline", "article", "cta", "links", "metadata", "humanize", "proofread"] as const;
type JobStage = (typeof stages)[number];

export async function enqueueGeneration(user: AuthenticatedUser, blogId: string, stage: JobStage, idempotencyKey?: string) {
  if (!stages.includes(stage)) throw new ApiError(400, "Unsupported generation stage", "VALIDATION_ERROR");
  await connectDB();
  const blog = await Blog.findOne({ _id: blogId, userId: user.id });
  if (!blog) throw new ApiError(404, "Blog not found", "NOT_FOUND");
  const key = idempotencyKey || randomUUID();
  const existing = await GenerationJob.findOne({ userId: user.id, idempotencyKey: key });
  if (existing) return existing;
  return GenerationJob.create({ userId: user.id, blogId: blog._id, generationStage: stage, idempotencyKey: key, payload: { blogId: blog._id.toString(), stage } });
}

async function runStage(job: { userId: Types.ObjectId; blogId: Types.ObjectId; generationStage: string }) {
  const userRecord = await User.findById(job.userId).lean();
  if (!userRecord) throw new Error("Job user no longer exists");
  const user: AuthenticatedUser = { id: job.userId.toString(), name: userRecord.name, email: userRecord.email };
  const id = job.blogId.toString();
  switch (job.generationStage) {
    case "outline": return generateOutline(id, user);
    case "article": return generateArticle(id, user);
    case "cta": return generateCTA(id, user);
    case "links": return suggestLinks(id, user);
    case "metadata": return generateMetadata(id, user);
    case "humanize": return processArticle(id, user, "humanize");
    case "proofread": return processArticle(id, user, "proofread");
    default: throw new Error("Unsupported generation stage");
  }
}

export async function processNextGenerationJob() {
  await connectDB();
  const job = await GenerationJob.findOneAndUpdate(
    { status: "queued", availableAt: { $lte: new Date() } },
    { $set: { status: "processing", startedAt: new Date() }, $inc: { attempts: 1 } },
    { new: true, sort: { availableAt: 1 } },
  );
  if (!job) return null;
  try {
    const result = await runStage(job);
    job.status = "completed";
    job.completedAt = new Date();
    job.result = { ok: true, stage: job.generationStage };
    await job.save();
    return { job, result };
  } catch (error) {
    job.errorMessage = error instanceof Error ? error.message : "Generation job failed";
    if (job.attempts < 3) {
      job.status = "queued";
      job.availableAt = new Date(Date.now() + job.attempts * 30_000);
    } else job.status = "failed";
    await job.save();
    return { job, error };
  }
}
