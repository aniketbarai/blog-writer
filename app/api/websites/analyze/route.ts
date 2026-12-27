import type { Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db/mongodb";
import { Website } from "@/models/Website";
import { Blog } from "@/models/Blog";
import { analyzeWebsite } from "@/lib/crawling/website-analyzer";
import { websiteAnalyzeSchema } from "@/lib/validations/website";
import { apiErrorResponse, ok, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export const maxDuration = 60;

async function updateWaitingBlogs(websiteId: Types.ObjectId, userId: string, status: "in-progress" | "completed" | "failed") {
  await Blog.updateMany(
    { websiteId, userId, workflowStage: "website-analysis" },
    {
      $set: {
        "stageStatuses.website-analysis": status,
        ...(status === "completed" ? { workflowStage: "outline", status: "in-progress" } : { status: status === "failed" ? "failed" : "in-progress" }),
      },
    },
  );
}

export async function POST(request: Request) {
  let websiteId: Types.ObjectId | null = null;
  try {
    const user = await requireUser();
    const input = await readJson(request, websiteAnalyzeSchema);
    await connectDB();
    const parsedUrl = new URL(input.websiteUrl);
    const domain = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
    const existing = await Website.findOne({ userId: user.id, domain });
    websiteId = existing?._id || null;
    if (existing?.analysisStatus === "in-progress") throw new ApiError(409, "This website is already being analyzed", "ANALYSIS_IN_PROGRESS");
    if (existing) {
      existing.analysisStatus = "in-progress";
      existing.crawlErrors = [];
      await existing.save();
      await updateWaitingBlogs(existing._id, user.id, "in-progress");
    }
    try {
      const analysis = await analyzeWebsite(input.websiteUrl);
      const website = await Website.findOneAndUpdate(
        { userId: user.id, domain },
        { $set: { ...analysis, userId: user.id }, $setOnInsert: { userId: user.id } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      );
      websiteId = website._id;
      await updateWaitingBlogs(websiteId, user.id, "completed");
      const value = website.toObject();
      return ok({ ...value, id: value._id.toString(), _id: undefined, userId: undefined, __v: undefined });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Website analysis failed";
      await Website.updateOne(
        { userId: user.id, domain },
        { $set: { analysisStatus: "failed", crawlErrors: [message] }, $setOnInsert: { userId: user.id, websiteUrl: parsedUrl.toString(), domain } },
        { upsert: true },
      );
      if (websiteId) await updateWaitingBlogs(websiteId, user.id, "failed");
      throw error instanceof ApiError ? error : new ApiError(422, message, "WEBSITE_ANALYSIS_FAILED");
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
