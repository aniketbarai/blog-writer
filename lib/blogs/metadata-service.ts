import { z } from "zod";
import { generateStructuredAI } from "@/lib/ai/client";
import { buildMetadataPrompt } from "@/lib/ai/prompts/metadata-generation";
import { getOwnedBlog } from "./blog-service";
import type { AuthenticatedUser } from "@/lib/auth";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import { htmlToPlainText } from "@/lib/seo/html";
import { generateSlug } from "@/lib/seo/slug";
import { validateMetadata } from "@/lib/ai/validators/metadata-validator";
import { resetBlogPipeline } from "./workflow-state";

const metadataSchema = z.object({ slug: z.string().min(1), metaTitle: z.string().min(1), metaDescription: z.string().min(1) });

export async function generateMetadata(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Generate the article before metadata", "PREREQUISITE_NOT_MET");
  if (blog.stageStatuses.cta !== "completed" || !blog.cta) throw new ApiError(409, "Complete the CTA before generating metadata", "PREREQUISITE_NOT_MET");
  if (blog.stageStatuses.links !== "completed") throw new ApiError(409, "Approve and insert the required links before generating metadata", "PREREQUISITE_NOT_MET");
  blog.stageStatuses.metadata = "in-progress";
  await blog.save();
  try {
    const prompt = buildMetadataPrompt({ title: blog.title, primaryKeywords: blog.primaryKeywords, articleText: htmlToPlainText(blog.articleHtml) });
    const result = await generateStructuredAI({ stage: "metadata", ...prompt, schema: metadataSchema, temperature: 0.3 });
    const fallbackSlug = generateSlug(`${blog.primaryKeywords[0]} ${blog.title}`);
    resetBlogPipeline(blog, "metadata");
    blog.slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result.data.slug) ? result.data.slug : fallbackSlug;
    blog.metaTitle = result.data.metaTitle.trim();
    blog.metaDescription = result.data.metaDescription.trim();
    const validation = validateMetadata({ slug: blog.slug, metaTitle: blog.metaTitle, metaDescription: blog.metaDescription, primaryKeywords: blog.primaryKeywords });
    blog.stageStatuses.metadata = validation.passed ? "completed" : "in-progress";
    blog.stageStatuses.humanization = "not-started";
    blog.workflowStage = validation.passed ? "humanization" : "metadata";
    blog.status = "in-progress";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "metadata", model: result.model, tokenUsage: result.usage, status: "success" });
    return { blog, validation };
  } catch (error) {
    blog.stageStatuses.metadata = "failed";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "metadata", status: "failed", errorMessage: error instanceof Error ? error.message : "Metadata generation failed" });
    throw error;
  }
}

export async function patchMetadata(id: string, user: AuthenticatedUser, input: { slug?: string; metaTitle?: string; metaDescription?: string }) {
  const blog = await getOwnedBlog(id, user.id);
  if (input.slug !== undefined) blog.slug = input.slug;
  if (input.metaTitle !== undefined) blog.metaTitle = input.metaTitle;
  if (input.metaDescription !== undefined) blog.metaDescription = input.metaDescription;
  const validation = validateMetadata({ slug: blog.slug, metaTitle: blog.metaTitle, metaDescription: blog.metaDescription, primaryKeywords: blog.primaryKeywords });
  resetBlogPipeline(blog, "humanization");
  blog.stageStatuses.metadata = validation.passed ? "completed" : "in-progress";
  blog.workflowStage = validation.passed ? "humanization" : "metadata";
  blog.status = "in-progress";
  await blog.save();
  return blog;
}
