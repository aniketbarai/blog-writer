import type { BlogStatus, StageStatus, WorkflowStage } from "@/types/blog";
import { initialStageStatuses, invalidateFrom } from "./workflow";
import { removeAllLinksFromHtml } from "@/lib/seo/link-renderer";
import { removeCtaFromHtml } from "@/lib/seo/html";

/**
 * The subset of a blog document needed to keep its multi-stage state coherent.
 * Keeping this structural makes the invalidation rules usable by services and tests.
 */
export type BlogWorkflowState = {
  stageStatuses: Record<WorkflowStage, StageStatus>;
  workflowStage: WorkflowStage;
  status: BlogStatus;
  humanizationStatus: StageStatus;
  proofreadingStatus: StageStatus;
  validationReport?: unknown;
  generatedOutline?: string[];
  approvedOutline?: unknown;
  articleHtml?: string;
  articleContent?: unknown;
  wordCount: number;
  cta?: unknown;
  internalLinks: unknown[];
  externalLinks: unknown[];
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
};

function clearArticle(blog: BlogWorkflowState) {
  blog.articleHtml = undefined;
  blog.articleContent = undefined;
  blog.wordCount = 0;
}

function clearCta(blog: BlogWorkflowState) {
  blog.cta = undefined;
  if (blog.articleHtml) blog.articleHtml = removeCtaFromHtml(blog.articleHtml);
}

function clearLinks(blog: BlogWorkflowState) {
  blog.internalLinks = [];
  blog.externalLinks = [];
  if (blog.articleHtml) blog.articleHtml = removeAllLinksFromHtml(blog.articleHtml);
}

function clearMetadata(blog: BlogWorkflowState) {
  blog.slug = undefined;
  blog.metaTitle = undefined;
  blog.metaDescription = undefined;
}

function clearProcessing(blog: BlogWorkflowState) {
  blog.humanizationStatus = "not-started";
  blog.proofreadingStatus = "not-started";
  blog.validationReport = undefined;
}

/**
 * Invalidate a stage and everything that depends on it. Content before the
 * supplied stage is deliberately preserved; content at and after it is removed.
 * Callers then record the new stage status and approval state.
 */
export function resetBlogPipeline(blog: BlogWorkflowState, fromStage: WorkflowStage) {
  switch (fromStage) {
    case "blog-info":
    case "website-analysis":
    case "outline":
      blog.generatedOutline = [];
      blog.approvedOutline = undefined;
      clearArticle(blog);
      clearCta(blog);
      clearLinks(blog);
      clearMetadata(blog);
      break;
    case "article":
      clearArticle(blog);
      clearCta(blog);
      clearLinks(blog);
      clearMetadata(blog);
      break;
    case "cta":
      clearCta(blog);
      clearLinks(blog);
      clearMetadata(blog);
      break;
    case "links":
      clearLinks(blog);
      clearMetadata(blog);
      break;
    case "metadata":
      clearMetadata(blog);
      break;
    case "humanization":
      break;
    case "validation":
      blog.validationReport = undefined;
      break;
  }

  if (fromStage !== "validation") clearProcessing(blog);
  const current = blog.stageStatuses || initialStageStatuses();
  const next = invalidateFrom(current, fromStage);
  next[fromStage] = "not-started";
  blog.stageStatuses = next;
  blog.workflowStage = fromStage === "blog-info" ? "website-analysis" : fromStage;
  blog.status = fromStage === "blog-info" ? "draft" : "in-progress";
}
