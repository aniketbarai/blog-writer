import { isValidObjectId, type HydratedDocument } from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { Blog, type IBlog } from "@/models/Blog";
import { Website } from "@/models/Website";
import { GenerationJob } from "@/models/GenerationJob";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import type { AuthenticatedUser } from "@/lib/auth";
import type { blogInputSchema, blogPatchSchema } from "@/lib/validations/blog";
import type { z } from "zod";
import { normalizeForMatching } from "@/lib/seo/word-count";
import { initialStageStatuses } from "./workflow";
import { resetBlogPipeline } from "./workflow-state";

export type BlogInput = z.infer<typeof blogInputSchema>;
export type BlogPatch = z.infer<typeof blogPatchSchema>;

function normalizeKeywords(input: Pick<BlogPatch, "primaryKeywords" | "commercialKeywords">) {
  const primary = (input.primaryKeywords || []).map((item) => ({ keyword: item.keyword.trim(), requiredCount: item.requiredCount, category: "primary" as const }));
  const commercial = (input.commercialKeywords || []).map((item) => ({ keyword: item.keyword.trim(), requiredCount: item.requiredCount, category: "commercial" as const }));
  const all = [...primary, ...commercial];
  const seen = new Set<string>();
  for (const item of all) {
    const key = normalizeForMatching(item.keyword);
    if (!key) throw new ApiError(400, "Keyword cannot be empty", "VALIDATION_ERROR");
    if (seen.has(key)) throw new ApiError(400, `Duplicate keyword: ${item.keyword}`, "DUPLICATE_KEYWORD");
    seen.add(key);
  }
  return { primary, commercial, requirements: all };
}

async function findOrCreateWebsite(user: AuthenticatedUser, websiteUrl: string) {
  const url = new URL(websiteUrl);
  const domain = url.hostname.toLowerCase().replace(/^www\./, "");
  await connectDB();
  const website = await Website.findOneAndUpdate(
    { userId: user.id, domain },
    { $setOnInsert: { userId: user.id, websiteUrl: url.toString(), domain, analysisStatus: "not-started" } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return website;
}

export async function createBlog(user: AuthenticatedUser, input: BlogInput) {
  const keywords = normalizeKeywords(input);
  const website = await findOrCreateWebsite(user, input.websiteUrl);
  const stageStatuses = initialStageStatuses();
  const analysisCompleted = website.analysisStatus === "completed";
  stageStatuses["website-analysis"] = analysisCompleted ? "completed" : "not-started";
  const blog = await Blog.create({
    userId: user.id,
    websiteId: website._id,
    title: input.title,
    primaryKeywords: keywords.primary.map((item) => item.keyword),
    commercialKeywords: keywords.commercial.map((item) => item.keyword),
    keywordRequirements: keywords.requirements,
    additionalInstructions: input.additionalInstructions || "",
    stageStatuses,
    workflowStage: analysisCompleted ? "outline" : "website-analysis",
    status: analysisCompleted ? "in-progress" : "draft",
  });
  return blog;
}

export async function getOwnedBlog(id: string, userId: string): Promise<HydratedDocument<IBlog>> {
  if (!isValidObjectId(id)) throw new ApiError(404, "Blog not found", "NOT_FOUND");
  await connectDB();
  const blog = await Blog.findOne({ _id: id, userId });
  if (!blog) throw new ApiError(404, "Blog not found", "NOT_FOUND");
  return blog;
}

export async function updateBlogInfo(id: string, user: AuthenticatedUser, patch: BlogPatch) {
  const blog = await getOwnedBlog(id, user.id);
  const currentWebsite = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  let analysisCompleted = currentWebsite?.analysisStatus === "completed";
  let websiteChanged = false;
  if (patch.websiteUrl) {
    const website = await findOrCreateWebsite(user, patch.websiteUrl);
    websiteChanged = website._id.toString() !== blog.websiteId.toString();
    analysisCompleted = website.analysisStatus === "completed";
    if (websiteChanged) blog.websiteId = website._id;
  }
  const keywords = normalizeKeywords({
    primaryKeywords: patch.primaryKeywords ?? blog.primaryKeywords.map((keyword) => ({
      keyword,
      requiredCount: blog.keywordRequirements.find((item) => item.keyword === keyword && item.category === "primary")?.requiredCount ?? 1,
    })),
    commercialKeywords: patch.commercialKeywords ?? blog.commercialKeywords.map((keyword) => ({
      keyword,
      requiredCount: blog.keywordRequirements.find((item) => item.keyword === keyword && item.category === "commercial")?.requiredCount ?? 1,
    })),
  });
  if (patch.title !== undefined) blog.title = patch.title;
  if (patch.primaryKeywords !== undefined) blog.primaryKeywords = keywords.primary.map((item) => item.keyword);
  if (patch.commercialKeywords !== undefined) blog.commercialKeywords = keywords.commercial.map((item) => item.keyword);
  if (patch.primaryKeywords !== undefined || patch.commercialKeywords !== undefined) blog.keywordRequirements = keywords.requirements;
  if (patch.additionalInstructions !== undefined) blog.additionalInstructions = patch.additionalInstructions;
  if (!keywords.primary.length) throw new ApiError(400, "Add at least one primary keyword", "VALIDATION_ERROR");
  if (patch.title !== undefined || patch.primaryKeywords !== undefined || patch.commercialKeywords !== undefined || patch.additionalInstructions !== undefined || websiteChanged) {
    // A brief change invalidates every generated stage. A completed analysis for
    // the selected website can still be reused without another crawl.
    resetBlogPipeline(blog, "blog-info");
    blog.stageStatuses["blog-info"] = "completed";
    blog.stageStatuses["website-analysis"] = analysisCompleted ? "completed" : "not-started";
    blog.workflowStage = analysisCompleted ? "outline" : "website-analysis";
    blog.status = analysisCompleted ? "in-progress" : "draft";
  }
  await blog.save();
  return blog;
}

export async function listBlogs(userId: string, query: { search?: string; status?: string }) {
  await connectDB();
  const filter: Record<string, unknown> = { userId };
  if (query.status) filter.status = query.status;
  if (query.search) filter.title = { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  return Blog.find(filter).sort({ updatedAt: -1 }).limit(100);
}

export async function duplicateOwnedBlog(id: string, user: AuthenticatedUser) {
  const original = await getOwnedBlog(id, user.id);
  const website = await Website.findOne({ _id: original.websiteId, userId: user.id });
  const analysisCompleted = website?.analysisStatus === "completed";
  const stageStatuses = initialStageStatuses();
  stageStatuses["website-analysis"] = analysisCompleted ? "completed" : "not-started";
  return Blog.create({
    userId: user.id,
    websiteId: original.websiteId,
    title: `${original.title} (Copy)`,
    primaryKeywords: original.primaryKeywords,
    commercialKeywords: original.commercialKeywords,
    keywordRequirements: original.keywordRequirements,
    additionalInstructions: original.additionalInstructions,
    stageStatuses,
    workflowStage: analysisCompleted ? "outline" : "website-analysis",
    status: analysisCompleted ? "in-progress" : "draft",
  });
}

export async function deleteOwnedBlog(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  await Promise.all([GenerationJob.deleteMany({ blogId: blog._id }), GenerationLog.deleteMany({ blogId: blog._id })]);
  await blog.deleteOne();
}
