import { createHash } from "node:crypto";
import { generateStructuredAI } from "@/lib/ai/client";
import { buildOutlinePrompt } from "@/lib/ai/prompts/outline-generation";
import { outlineResponseSchema, validateOutlineResponse } from "@/lib/ai/validators/outline-validator";
import { Website } from "@/models/Website";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import type { AuthenticatedUser } from "@/lib/auth";
import { getOwnedBlog } from "./blog-service";
import { resetBlogPipeline } from "./workflow-state";

export async function generateOutline(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website || website.analysisStatus !== "completed") throw new ApiError(409, "Complete website analysis before generating an outline", "PREREQUISITE_NOT_MET");
  resetBlogPipeline(blog, "outline");
  blog.stageStatuses["website-analysis"] = "completed";
  blog.stageStatuses.outline = "in-progress";
  blog.status = "in-progress";
  await blog.save();
  try {
    const prompt = buildOutlinePrompt({
      title: blog.title,
      primaryKeywords: blog.primaryKeywords,
      commercialKeywords: blog.commercialKeywords,
      additionalInstructions: blog.additionalInstructions,
      websiteContext: JSON.stringify(website.businessContext || {}),
    });
    const result = await generateStructuredAI({ stage: "outline", ...prompt, schema: outlineResponseSchema, temperature: 0.5 });
    const headings = validateOutlineResponse(result.data);
    blog.generatedOutline = headings;
    blog.approvedOutline = undefined;
    blog.stageStatuses.outline = "awaiting-approval";
    blog.workflowStage = "outline";
    blog.status = "awaiting-approval";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "outline", model: result.model, inputSummary: blog.title, outputSummary: `${headings.length} headings generated`, tokenUsage: result.usage, status: "success" });
    return { blog, headings };
  } catch (error) {
    blog.stageStatuses.outline = "failed";
    blog.status = "failed";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "outline", status: "failed", errorMessage: error instanceof Error ? error.message : "Outline generation failed" });
    throw error;
  }
}

export async function approveOutline(id: string, user: AuthenticatedUser, headings: string[]) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.generatedOutline?.length) throw new ApiError(409, "Generate an outline first", "PREREQUISITE_NOT_MET");
  if (blog.approvedOutline?.approvedAt) {
    if (JSON.stringify(blog.approvedOutline.headings) === JSON.stringify(headings)) return blog;
    throw new ApiError(409, "The outline is already approved. Regenerate it before approving a different outline.", "APPROVED_CONTENT_LOCKED");
  }
  if (headings.length < 7 || headings.length > 8) throw new ApiError(400, "The approved outline must contain 7 or 8 H2 headings", "VALIDATION_ERROR");
  if (new Set(headings.map((heading) => heading.toLocaleLowerCase())).size !== headings.length) throw new ApiError(400, "Outline headings must be unique", "VALIDATION_ERROR");
  const snapshotHash = createHash("sha256").update(JSON.stringify(headings)).digest("hex");
  // Approving a revised outline invalidates any article made from an older draft.
  resetBlogPipeline(blog, "article");
  blog.approvedOutline = { headings, approvedAt: new Date(), snapshotHash };
  blog.generatedOutline = headings;
  blog.stageStatuses.outline = "approved";
  blog.stageStatuses.article = "not-started";
  blog.workflowStage = "article";
  blog.status = "in-progress";
  blog.validationReport = undefined;
  await blog.save();
  return blog;
}

export async function updateOutline(id: string, user: AuthenticatedUser, headings: string[]) {
  const blog = await getOwnedBlog(id, user.id);
  if (blog.approvedOutline?.approvedAt) throw new ApiError(409, "The outline is approved. Request a revision instead of silently changing it.", "APPROVED_CONTENT_LOCKED");
  if (!headings.length || headings.length > 20) throw new ApiError(400, "Invalid outline", "VALIDATION_ERROR");
  const normalized = headings.map((heading) => heading.replace(/\s+/g, " ").trim());
  if (normalized.some((heading) => !heading) || new Set(normalized.map((heading) => heading.toLocaleLowerCase())).size !== normalized.length) throw new ApiError(400, "Outline headings must be non-empty and unique", "VALIDATION_ERROR");
  resetBlogPipeline(blog, "outline");
  blog.generatedOutline = normalized;
  blog.stageStatuses.outline = "awaiting-approval";
  blog.workflowStage = "outline";
  blog.status = "awaiting-approval";
  await blog.save();
  return blog;
}
