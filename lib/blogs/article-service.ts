import { z } from "zod";
import type { Types } from "mongoose";
import { generateStructuredAI } from "@/lib/ai/client";
import { buildArticlePrompt } from "@/lib/ai/prompts/article-generation";
import { buildCTAPrompt } from "@/lib/ai/prompts/cta-generation";
import { articleDraftSchema, validateArticleDraft } from "@/lib/ai/validators/article-validator";
import { getOwnedBlog } from "./blog-service";
import type { AuthenticatedUser } from "@/lib/auth";
import { Website } from "@/models/Website";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import { draftToArticleContent, draftToArticleHtml, htmlToArticleContent, insertCtaIntoHtml } from "@/lib/seo/article-renderer";
import { validateArticleStructure } from "@/lib/ai/validators/article-structure-validator";
import { resetBlogPipeline } from "./workflow-state";
import { removeAllLinksFromHtml } from "@/lib/seo/link-renderer";
import { sanitizeArticleHtml, htmlToPlainText, getHtmlElements, removeCtaFromHtml } from "@/lib/seo/html";
import { countWords, getKeywordCounts } from "@/lib/seo/word-count";
import type { ArticleDraft } from "@/lib/seo/article-renderer";

async function saveGenerationLog(userId: string, blogId: Types.ObjectId, stage: string, status: "success" | "failed", model?: string, usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number }, errorMessage?: string) {
  await GenerationLog.create({ userId, blogId, generationStage: stage, model, tokenUsage: usage, status, errorMessage });
}

export async function generateArticle(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.approvedOutline?.approvedAt || !blog.approvedOutline.headings.length) throw new ApiError(409, "Approve the outline before generating the article", "PREREQUISITE_NOT_MET");
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  resetBlogPipeline(blog, "article");
  blog.stageStatuses.article = "in-progress";
  blog.status = "in-progress";
  await blog.save();
  let lastValidation = "";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const prompt = buildArticlePrompt({
        title: blog.title,
        primaryKeywords: blog.primaryKeywords,
        commercialKeywords: blog.commercialKeywords,
        keywordRequirements: blog.keywordRequirements,
        approvedHeadings: blog.approvedOutline.headings,
        websiteContext: JSON.stringify(website?.businessContext || {}),
        additionalInstructions: blog.additionalInstructions,
        targetWordCount: 1150,
      });
      if (attempt > 0) prompt.user += `\n\nRevision feedback: the previous draft did not meet the exact word or keyword requirements. Current validation: ${lastValidation}. Produce a fully revised draft.`;
      const result = await generateStructuredAI({ stage: "article", ...prompt, schema: articleDraftSchema, temperature: attempt === 0 ? 0.55 : 0.35, maxRetries: 1, timeoutMs: 120_000 });
      const draft = validateArticleDraft(result.data, blog.approvedOutline.headings) as ArticleDraft;
      const html = draftToArticleHtml(draft, blog.title);
      const text = htmlToPlainText(html);
      const wordCount = countWords(text);
      const keywordCounts = getKeywordCounts(text, blog.keywordRequirements);
      lastValidation = `words=${wordCount}; ${keywordCounts.map((item) => `${item.keyword}=${item.actualCount}/${item.requiredCount}`).join("; ")}`;
      const valid = wordCount >= 1100 && wordCount <= 1200 && keywordCounts.every((item) => item.matches);
      blog.articleContent = draftToArticleContent(draft, blog.title) as unknown as Record<string, unknown>;
      blog.articleHtml = html;
      blog.wordCount = wordCount;
      blog.cta = undefined;
      blog.internalLinks = [];
      blog.externalLinks = [];
      blog.slug = undefined;
      blog.metaTitle = undefined;
      blog.metaDescription = undefined;
      blog.humanizationStatus = "not-started";
      blog.proofreadingStatus = "not-started";
      blog.validationReport = undefined;
      blog.stageStatuses.article = valid ? "completed" : "failed";
      blog.stageStatuses.cta = "not-started";
      blog.workflowStage = valid ? "cta" : "article";
      blog.status = valid ? "in-progress" : "failed";
      await blog.save();
      await saveGenerationLog(user.id, blog._id, "article", valid ? "success" : "failed", result.model, result.usage, valid ? undefined : lastValidation);
      if (valid) return { blog, wordCount, keywordCounts, warnings: [] };
    } catch (error) {
      lastValidation = error instanceof Error ? error.message : "Article generation failed";
      if (attempt === 2) {
        blog.stageStatuses.article = "failed";
        blog.status = "failed";
        await blog.save();
        await saveGenerationLog(user.id, blog._id, "article", "failed", undefined, undefined, lastValidation);
        throw error;
      }
    }
  }
  return { blog, wordCount: blog.wordCount, keywordCounts: getKeywordCounts(htmlToPlainText(blog.articleHtml || ""), blog.keywordRequirements), warnings: [lastValidation] };
}

export async function patchArticle(id: string, user: AuthenticatedUser, articleHtml: string) {
  const blog = await getOwnedBlog(id, user.id);
  const sanitized = removeCtaFromHtml(removeAllLinksFromHtml(sanitizeArticleHtml(articleHtml)));
  if (!sanitized.trim()) throw new ApiError(400, "Article content cannot be empty", "VALIDATION_ERROR");
  if (blog.approvedOutline?.approvedAt) {
    const { $ } = getHtmlElements(sanitized);
    const h1s = $("h1").map((_, element) => $(element).text().trim()).get();
    const h2s = $("h2").map((_, element) => $(element).text().trim()).get();
    const structurePreserved = h1s.length === 1 && h1s[0] === blog.title && JSON.stringify(h2s) === JSON.stringify(blog.approvedOutline.headings);
    if (!structurePreserved) throw new ApiError(409, "Approved H1/H2 headings are locked. Revise the outline instead of changing them through article autosave.", "APPROVED_STRUCTURE_CHANGED");
  }
  const structure = validateArticleStructure({ html: sanitized, approvedHeadings: blog.approvedOutline?.headings || [], keywordRequirements: blog.keywordRequirements, title: blog.title, ctaRequired: false });
  resetBlogPipeline(blog, "cta");
  blog.articleHtml = sanitized;
  blog.articleContent = htmlToArticleContent(sanitized) as unknown as Record<string, unknown>;
  blog.wordCount = countWords(htmlToPlainText(sanitized));
  blog.stageStatuses.article = structure.passed ? "completed" : "in-progress";
  blog.workflowStage = "article";
  blog.status = "in-progress";
  await blog.save();
  return blog;
}

export async function generateCTA(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Generate the article before creating a CTA", "PREREQUISITE_NOT_MET");
  if (!blog.approvedOutline?.approvedAt) throw new ApiError(409, "Approve the outline before creating a CTA", "PREREQUISITE_NOT_MET");
  const before = validateArticleStructure({ html: blog.articleHtml, approvedHeadings: blog.approvedOutline.headings, keywordRequirements: blog.keywordRequirements, title: blog.title, ctaRequired: false });
  if (!before.passed) throw new ApiError(409, "Revise the article until its length, headings, and keyword requirements pass before creating a CTA", "ARTICLE_VALIDATION_FAILED", before.checks.filter((check) => !check.passed));
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  blog.stageStatuses.cta = "in-progress";
  blog.status = "in-progress";
  await blog.save();
  try {
    const prompt = buildCTAPrompt({ title: blog.title, businessContext: JSON.stringify(website?.businessContext || {}), commercialKeywords: blog.commercialKeywords, additionalInstructions: blog.additionalInstructions });
    const result = await generateStructuredAI({ stage: "cta", ...prompt, schema: z.object({ cta: z.string().trim().min(1).max(1000) }), temperature: 0.5 });
    const html = removeAllLinksFromHtml(insertCtaIntoHtml(blog.articleHtml, result.data.cta));
    const structure = validateArticleStructure({ html, approvedHeadings: blog.approvedOutline.headings, keywordRequirements: blog.keywordRequirements, ctaText: result.data.cta, title: blog.title });
    if (!structure.passed) throw new ApiError(422, "The CTA changed a required article constraint. Try a shorter CTA or revise the article.", "CTA_VALIDATION_FAILED", structure.checks.filter((check) => !check.passed));
    resetBlogPipeline(blog, "cta");
    blog.articleHtml = html;
    blog.articleContent = htmlToArticleContent(html) as unknown as Record<string, unknown>;
    blog.wordCount = countWords(htmlToPlainText(html));
    blog.cta = { text: result.data.cta, position: "after-introduction", approvedAt: new Date() };
    blog.stageStatuses.article = "completed";
    blog.stageStatuses.cta = "completed";
    blog.stageStatuses.links = "not-started";
    blog.workflowStage = "links";
    blog.status = "in-progress";
    await blog.save();
    await saveGenerationLog(user.id, blog._id, "cta", "success", result.model, result.usage);
    return blog;
  } catch (error) {
    blog.stageStatuses.cta = "failed";
    blog.status = "failed";
    await blog.save();
    await saveGenerationLog(user.id, blog._id, "cta", "failed", undefined, undefined, error instanceof Error ? error.message : "CTA generation failed");
    throw error;
  }
}

export async function patchCTA(id: string, user: AuthenticatedUser, text: string) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml || !blog.cta) throw new ApiError(409, "Generate the CTA before editing it", "PREREQUISITE_NOT_MET");
  if (!blog.approvedOutline?.approvedAt) throw new ApiError(409, "Approve the outline before editing the CTA", "PREREQUISITE_NOT_MET");
  const html = insertCtaIntoHtml(blog.articleHtml, text);
  const structure = validateArticleStructure({ html, approvedHeadings: blog.approvedOutline.headings, keywordRequirements: blog.keywordRequirements, ctaText: text, title: blog.title });
  if (!structure.passed) throw new ApiError(422, "The edited CTA violates a required article constraint", "CTA_VALIDATION_FAILED", structure.checks.filter((check) => !check.passed));
  const approvedInternal = blog.internalLinks.filter((link) => link.status === "approved" && link.insertedAt).length;
  const approvedWikipedia = blog.externalLinks.filter((link) => link.status === "approved" && link.insertedAt).length;
  const linksComplete = approvedInternal === 2 && approvedWikipedia === 1;
  resetBlogPipeline(blog, "metadata");
  blog.articleHtml = html;
  blog.articleContent = htmlToArticleContent(html) as unknown as Record<string, unknown>;
  blog.wordCount = countWords(htmlToPlainText(html));
  blog.cta = { text, position: "after-introduction", approvedAt: blog.cta?.approvedAt || new Date() };
  blog.stageStatuses.cta = "completed";
  blog.stageStatuses.links = linksComplete ? "completed" : "awaiting-approval";
  blog.workflowStage = linksComplete ? "metadata" : "links";
  blog.status = linksComplete ? "in-progress" : "awaiting-approval";
  await blog.save();
  return blog;
}
