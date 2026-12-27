import { randomUUID } from "node:crypto";
import { z } from "zod";
import { generateStructuredAI } from "@/lib/ai/client";
import { buildLinkPrompt } from "@/lib/ai/prompts/link-suggestion";
import { validateArticleLinks, verifyLinkUrl } from "@/lib/ai/validators/link-validator";
import { getOwnedBlog } from "./blog-service";
import { resetBlogPipeline } from "./workflow-state";
import type { AuthenticatedUser } from "@/lib/auth";
import { Website } from "@/models/Website";
import { GenerationLog } from "@/models/GenerationLog";
import { ApiError } from "@/lib/api-error";
import { htmlToPlainText } from "@/lib/seo/html";
import { countWords } from "@/lib/seo/word-count";
import { htmlToArticleContent } from "@/lib/seo/article-renderer";
import { insertLinkIntoHtml, removeLinkFromHtml } from "@/lib/seo/link-renderer";
import { findWikipediaCandidates } from "@/lib/seo/wikipedia";
import type { LinkApproval } from "@/types/blog";

const suggestionSchema = z.object({
  internalLinks: z.array(z.object({ title: z.string().min(1), url: z.string().url(), anchorText: z.string().min(1), paragraphId: z.string().optional(), reason: z.string().optional() })).length(2),
  wikipediaLink: z.object({ title: z.string().min(1), url: z.string().url(), anchorText: z.string().min(1), paragraphId: z.string().optional(), reason: z.string().optional() }),
});

function sameDomain(url: string, websiteUrl: string) {
  try {
    const a = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    const b = new URL(websiteUrl).hostname.toLowerCase().replace(/^www\./, "");
    return a === b;
  } catch { return false; }
}

function isWikipedia(url: string) {
  try { return /(^|\.)wikipedia\.org$/i.test(new URL(url).hostname); } catch { return false; }
}

export async function suggestLinks(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Generate the article before suggesting links", "PREREQUISITE_NOT_MET");
  if (blog.stageStatuses.cta !== "completed" || !blog.cta) throw new ApiError(409, "Generate and approve the CTA before suggesting links", "PREREQUISITE_NOT_MET");
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website) throw new ApiError(404, "Website analysis not found", "NOT_FOUND");
  const internalCandidates = (website.discoveredPages || []).filter((page) => page.kind === "blog" || website.discoveredBlogUrls.includes(page.url)).map((page) => ({ url: page.url, title: page.title || page.url, description: page.description }));
  if (internalCandidates.length < 2) throw new ApiError(422, "At least two discovered blog URLs are needed for internal link suggestions. Add blog content to the website and analyze it again.", "INSUFFICIENT_INTERNAL_URLS");
  const wikipediaCandidates = await findWikipediaCandidates(`${blog.title} ${blog.primaryKeywords.join(" ")}`);
  if (!wikipediaCandidates.length) throw new ApiError(422, "No relevant Wikipedia article could be found", "WIKIPEDIA_NOT_FOUND");
  blog.stageStatuses.links = "in-progress";
  await blog.save();
  try {
    const prompt = buildLinkPrompt({ title: blog.title, articleText: htmlToPlainText(blog.articleHtml), discoveredInternalUrls: internalCandidates, wikipediaCandidates });
    const result = await generateStructuredAI({ stage: "links", ...prompt, schema: suggestionSchema, temperature: 0.35, maxRetries: 2 });
    const internalUrls = new Set(internalCandidates.map((item) => item.url));
    const wikiUrls = new Set(wikipediaCandidates.map((item) => item.url));
    if (result.data.internalLinks.some((item) => !internalUrls.has(item.url)) || !wikiUrls.has(result.data.wikipediaLink.url)) throw new Error("AI suggested a URL that was not supplied for verification");
    const toSuggestion = (item: z.infer<typeof suggestionSchema>["internalLinks"][number], kind: "internal" | "wikipedia"): LinkApproval => ({ ...item, id: randomUUID(), kind, status: "suggested" });
    resetBlogPipeline(blog, "links");
    blog.articleContent = htmlToArticleContent(blog.articleHtml || "") as unknown as Record<string, unknown>;
    blog.wordCount = countWords(htmlToPlainText(blog.articleHtml || ""));
    blog.internalLinks = result.data.internalLinks.map((item) => toSuggestion(item, "internal"));
    blog.externalLinks = [toSuggestion(result.data.wikipediaLink, "wikipedia")];
    blog.stageStatuses.links = "awaiting-approval";
    blog.workflowStage = "links";
    blog.status = "awaiting-approval";
    blog.validationReport = undefined;
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "links", model: result.model, tokenUsage: result.usage, inputSummary: `${internalCandidates.length} internal candidates`, outputSummary: "Two internal and one Wikipedia suggestion", status: "success" });
    return blog;
  } catch (error) {
    blog.stageStatuses.links = "failed";
    blog.status = "failed";
    await blog.save();
    await GenerationLog.create({ userId: user.id, blogId: blog._id, generationStage: "links", status: "failed", errorMessage: error instanceof Error ? error.message : "Link suggestion failed" });
    throw error;
  }
}

export async function approveLink(id: string, user: AuthenticatedUser, input: { linkId: string; status: "approved" | "rejected"; url?: string; anchorText?: string; title?: string; paragraphId?: string }) {
  const blog = await getOwnedBlog(id, user.id);
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website) throw new ApiError(404, "Website not found", "NOT_FOUND");
  const collection = blog.internalLinks.some((item) => item.id === input.linkId) ? blog.internalLinks : blog.externalLinks;
  const link = collection.find((item) => item.id === input.linkId);
  if (!link) throw new ApiError(404, "Link suggestion not found", "NOT_FOUND");
  const allLinks = [...blog.internalLinks, ...blog.externalLinks];
  const finish = () => {
    const approvedInternal = blog.internalLinks.filter((item) => item.kind === "internal" && item.status === "approved" && item.insertedAt).length;
    const approvedWikipedia = blog.externalLinks.filter((item) => item.kind === "wikipedia" && item.status === "approved" && item.insertedAt).length;
    const complete = approvedInternal === 2 && approvedWikipedia === 1;
    blog.stageStatuses.links = complete ? "completed" : "awaiting-approval";
    blog.workflowStage = complete ? "metadata" : "links";
    blog.status = complete ? "in-progress" : "awaiting-approval";
  };

  if (input.status === "rejected") {
    if (link.insertedAt && blog.articleHtml) blog.articleHtml = removeLinkFromHtml(blog.articleHtml, link.url);
    link.status = "rejected";
    link.insertedAt = undefined;
    link.approvedAt = undefined;
    blog.articleContent = htmlToArticleContent(blog.articleHtml || "") as unknown as Record<string, unknown>;
    blog.wordCount = countWords(htmlToPlainText(blog.articleHtml || ""));
    resetBlogPipeline(blog, "metadata");
    finish();
    await blog.save();
    return blog;
  }

  const url = input.url || link.url;
  const anchorText = input.anchorText || link.anchorText;
  if (!anchorText.trim()) throw new ApiError(400, "Anchor text is required", "VALIDATION_ERROR");
  if (link.kind === "internal") {
    if (!sameDomain(url, website.websiteUrl)) throw new ApiError(400, "Internal links must belong to the provided website", "INVALID_INTERNAL_URL");
    if (isWikipedia(url)) throw new ApiError(400, "Internal links cannot point to Wikipedia", "INVALID_INTERNAL_URL");
  } else if (!isWikipedia(url)) throw new ApiError(400, "The external link must be a Wikipedia URL", "INVALID_WIKIPEDIA_URL");
  if (!(await verifyLinkUrl(url))) throw new ApiError(422, "The link destination could not be verified", "BROKEN_LINK");
  if (allLinks.some((item) => item.id !== link.id && item.status === "approved" && item.url === url)) throw new ApiError(409, "This URL is already approved", "DUPLICATE_LINK");
  const otherApprovedInternal = blog.internalLinks.filter((item) => item.id !== link.id && item.status === "approved" && item.insertedAt).length;
  const otherApprovedWikipedia = blog.externalLinks.filter((item) => item.id !== link.id && item.status === "approved" && item.insertedAt).length;
  if ((link.kind === "internal" && otherApprovedInternal >= 2) || (link.kind === "wikipedia" && otherApprovedWikipedia >= 1)) throw new ApiError(409, "The required number of links has already been approved", "LINK_LIMIT_REACHED");
  if (!blog.articleHtml) throw new ApiError(409, "Generate the article before approving links", "PREREQUISITE_NOT_MET");

  let candidate: string;
  try {
    candidate = insertLinkIntoHtml(blog.articleHtml, {
      url,
      anchorText,
      paragraphId: input.paragraphId || link.paragraphId,
      previousUrl: link.insertedAt ? link.url : undefined,
    });
  } catch (error) {
    throw new ApiError(422, error instanceof Error ? error.message : "The link could not be inserted", "LINK_INSERTION_FAILED");
  }

  link.url = url;
  link.anchorText = anchorText;
  link.title = input.title || link.title;
  link.paragraphId = input.paragraphId || link.paragraphId;
  link.status = "approved";
  link.approvedAt = new Date();
  link.insertedAt = new Date();
  blog.articleHtml = candidate;
  resetBlogPipeline(blog, "metadata");
  blog.articleContent = htmlToArticleContent(candidate) as unknown as Record<string, unknown>;
  blog.wordCount = countWords(htmlToPlainText(candidate));
  finish();
  await blog.save();
  return blog;
}

export async function validateLinks(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Article not found", "PREREQUISITE_NOT_MET");
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website) throw new ApiError(404, "Website not found", "NOT_FOUND");
  const approvedInternal = blog.internalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => link.url);
  const approvedWikipedia = blog.externalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => link.url);
  const result = validateArticleLinks(blog.articleHtml, website.websiteUrl, approvedInternal, approvedWikipedia);
  const urls = [...result.internal, ...result.wikipedia].map((link) => link.href);
  const verified = await Promise.all(urls.map(async (url) => ({ url, valid: await verifyLinkUrl(url) })));
  return { ...result, urlVerification: verified, passed: result.passed && verified.length === 3 && verified.every((item) => item.valid) };
}
