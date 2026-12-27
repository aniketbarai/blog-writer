import { z } from "zod";
import { generateStructuredAI } from "@/lib/ai/client";
import { buildHumanizationPrompt } from "@/lib/ai/prompts/humanization";
import { buildProofreadingPrompt } from "@/lib/ai/prompts/proofreading";
import { validateArticleStructure } from "@/lib/ai/validators/article-structure-validator";
import { validateArticleLinks } from "@/lib/ai/validators/link-validator";
import { getOwnedBlog } from "./blog-service";
import { resetBlogPipeline } from "./workflow-state";
import type { AuthenticatedUser } from "@/lib/auth";
import { Website } from "@/models/Website";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import { sanitizeArticleHtml, htmlToPlainText } from "@/lib/seo/html";
import { htmlToArticleContent } from "@/lib/seo/article-renderer";
import { countWords } from "@/lib/seo/word-count";

const humanizeSchema = z.object({ articleHtml: z.string().min(1) });
const proofreadSchema = z.object({ articleHtml: z.string().min(1), report: z.string().optional() });

function criticalChecksFail(checks: Array<{ id: string; passed: boolean }>) {
  // Humanization and proofreading must not hide length, keyword, structure,
  // CTA, or link regressions behind a completed stage status.
  return checks.some((check) => !check.passed);
}

export async function processArticle(id: string, user: AuthenticatedUser, kind: "humanize" | "proofread") {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Generate the article first", "PREREQUISITE_NOT_MET");
  if (kind === "humanize" && blog.stageStatuses.metadata !== "completed") throw new ApiError(409, "Complete SEO metadata before humanization", "PREREQUISITE_NOT_MET");
  if (kind === "proofread" && (blog.humanizationStatus !== "completed" || blog.stageStatuses.metadata !== "completed")) throw new ApiError(409, "Complete humanization and metadata before proofreading", "PREREQUISITE_NOT_MET");
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website) throw new ApiError(404, "Website not found", "NOT_FOUND");
  const originalHtml = blog.articleHtml;
  if (kind === "humanize") {
    resetBlogPipeline(blog, "humanization");
    blog.humanizationStatus = "in-progress";
  } else {
    blog.proofreadingStatus = "in-progress";
    blog.stageStatuses.humanization = "in-progress";
    blog.validationReport = undefined;
  }
  await blog.save();
  try {
    let lastError = "Processing failed";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const approvedInternal = blog.internalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => ({ url: link.url, anchorText: link.anchorText }));
        const approvedWikipedia = blog.externalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => ({ url: link.url, anchorText: link.anchorText }));
        const prompt = kind === "humanize"
          ? buildHumanizationPrompt({ articleHtml: blog.articleHtml, approvedHeadings: blog.approvedOutline?.headings || [], keywordRequirements: blog.keywordRequirements, internalLinks: approvedInternal, wikipediaLinks: approvedWikipedia })
          : buildProofreadingPrompt({ articleHtml: blog.articleHtml, approvedHeadings: blog.approvedOutline?.headings || [], keywordRequirements: blog.keywordRequirements, internalLinks: approvedInternal, wikipediaLinks: approvedWikipedia });
        const result = await generateStructuredAI({
          stage: kind === "humanize" ? "humanization" : "proofreading",
          ...prompt,
          schema: kind === "humanize" ? humanizeSchema : proofreadSchema,
          temperature: 0.25,
          maxRetries: 1,
          timeoutMs: 120_000,
        });
        const data = result.data as { articleHtml: string; report?: string };
        const candidate = sanitizeArticleHtml(data.articleHtml);
        const structure = validateArticleStructure({ html: candidate, approvedHeadings: blog.approvedOutline?.headings || [], keywordRequirements: blog.keywordRequirements, ctaText: blog.cta?.text, title: blog.title });
        const links = validateArticleLinks(candidate, website.websiteUrl, approvedInternal.map((link) => link.url), approvedWikipedia.map((link) => link.url));
        if (criticalChecksFail([...structure.checks, ...links.checks])) {
          lastError = "The processed article changed approved structure, CTA placement, or links";
          blog.articleHtml = originalHtml;
          continue;
        }
        blog.articleHtml = candidate;
        blog.articleContent = htmlToArticleContent(candidate) as unknown as Record<string, unknown>;
        blog.wordCount = countWords(htmlToPlainText(candidate));
        if (kind === "humanize") {
          blog.humanizationStatus = "completed";
          blog.proofreadingStatus = "not-started";
          blog.stageStatuses.humanization = "in-progress";
          blog.workflowStage = "humanization";
        } else {
          blog.proofreadingStatus = "completed";
          blog.stageStatuses.humanization = "completed";
          blog.workflowStage = "validation";
        }
        blog.stageStatuses.validation = "not-started";
        blog.status = "in-progress";
        blog.validationReport = undefined;
        await blog.save();
        await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: kind, model: result.model, tokenUsage: result.usage, inputSummary: "Saved article revision", outputSummary: data.report || `${kind} completed`, status: "success" });
        return { blog, warnings: [...structure.checks, ...links.checks].filter((check) => !check.passed) };
      } catch (error) {
        lastError = error instanceof Error ? error.message : lastError;
        blog.articleHtml = originalHtml;
      }
    }
    throw new ApiError(422, lastError, "PROCESSING_VALIDATION_FAILED");
  } catch (error) {
    blog.articleHtml = originalHtml;
    if (kind === "humanize") {
      blog.humanizationStatus = "failed";
      blog.stageStatuses.humanization = "failed";
    } else {
      blog.proofreadingStatus = "failed";
      blog.stageStatuses.humanization = "in-progress";
    }
    blog.status = "failed";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: kind, status: "failed", errorMessage: error instanceof Error ? error.message : "Processing failed" });
    throw error;
  }
}
