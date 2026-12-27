import { getOwnedBlog } from "./blog-service";
import type { AuthenticatedUser } from "@/lib/auth";
import { Website } from "@/models/Website";
import { ApiError } from "@/lib/api-error";
import { validateArticleStructure } from "@/lib/ai/validators/article-structure-validator";
import { validateArticleLinks, verifyLinkUrl, type LinkCheck } from "@/lib/ai/validators/link-validator";
import { validateMetadata } from "@/lib/ai/validators/metadata-validator";
import type { ValidationReport } from "@/types/blog";

export async function validateBlog(id: string, user: AuthenticatedUser) {
  const blog = await getOwnedBlog(id, user.id);
  if (!blog.articleHtml) throw new ApiError(409, "Generate an article before validation", "PREREQUISITE_NOT_MET");
  const website = await Website.findOne({ _id: blog.websiteId, userId: user.id });
  if (!website) throw new ApiError(404, "Website not found", "NOT_FOUND");
  const approvedInternal = blog.internalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => link.url);
  const approvedWikipedia = blog.externalLinks.filter((link) => link.status === "approved" && link.insertedAt).map((link) => link.url);
  const structure = validateArticleStructure({ html: blog.articleHtml, approvedHeadings: blog.approvedOutline?.headings || [], keywordRequirements: blog.keywordRequirements, ctaText: blog.cta?.text, title: blog.title });
  const links = validateArticleLinks(blog.articleHtml, website.websiteUrl, approvedInternal, approvedWikipedia);
  const metadata = validateMetadata({ slug: blog.slug, metaTitle: blog.metaTitle, metaDescription: blog.metaDescription, primaryKeywords: blog.primaryKeywords });
  const prerequisiteChecks: LinkCheck[] = [
    { id: "website-analysis-complete", label: "Website analysis is complete", passed: website.analysisStatus === "completed" && blog.stageStatuses["website-analysis"] === "completed", actual: website.analysisStatus, expected: "completed", repairAction: "Analyze the website again before finalization." },
    { id: "outline-approved", label: "Outline is explicitly approved", passed: !!blog.approvedOutline?.approvedAt, actual: blog.approvedOutline?.approvedAt ? "yes" : "no", expected: "approved", repairAction: "Approve the outline before finalization." },
    { id: "article-stage-complete", label: "Article generation stage is complete", passed: blog.stageStatuses.article === "completed", actual: blog.stageStatuses.article, expected: "completed", repairAction: "Generate or revise the article until its structure and keywords pass." },
    { id: "cta-stage-complete", label: "CTA stage is complete", passed: blog.stageStatuses.cta === "completed" && !!blog.cta?.approvedAt, actual: blog.stageStatuses.cta, expected: "completed", repairAction: "Generate or edit the CTA before finalization." },
    { id: "links-stage-complete", label: "Link approval stage is complete", passed: blog.stageStatuses.links === "completed", actual: blog.stageStatuses.links, expected: "completed", repairAction: "Approve and insert the required links." },
    { id: "metadata-stage-complete", label: "Metadata stage is complete", passed: blog.stageStatuses.metadata === "completed", actual: blog.stageStatuses.metadata, expected: "completed", repairAction: "Save valid SEO metadata." },
    { id: "humanization-complete", label: "Humanization stage is completed", passed: blog.humanizationStatus === "completed", actual: blog.humanizationStatus, expected: "completed", repairAction: "Run the humanization stage." },
    { id: "proofreading-complete", label: "Grammar and proofreading checks are completed", passed: blog.proofreadingStatus === "completed", actual: blog.proofreadingStatus, expected: "completed", repairAction: "Run the proofreading stage." },
    { id: "humanization-stage-complete", label: "Combined humanization and proofreading stage is complete", passed: blog.stageStatuses.humanization === "completed", actual: blog.stageStatuses.humanization, expected: "completed", repairAction: "Complete both processing steps." },
  ];
  const urls = [...links.internal, ...links.wikipedia].map((link) => link.href);
  const urlResults = await Promise.all(urls.map(async (url) => ({ url, valid: await verifyLinkUrl(url) })));
  const urlCheck: LinkCheck = { id: "url-reachability", label: "All three hyperlink destinations are reachable", passed: urlResults.length === 3 && urlResults.every((result) => result.valid), actual: urlResults.filter((result) => !result.valid).length, expected: "3 reachable", repairAction: "Replace broken links with verified destinations." };
  const checks = [...structure.checks, ...links.checks, ...metadata.checks, ...prerequisiteChecks, urlCheck];
  const passed = checks.every((check) => check.passed);
  const failed = checks.filter((check) => !check.passed);
  const report: ValidationReport = {
    status: passed ? "passed" : "failed",
    validatedAt: new Date(),
    checks,
    summary: passed ? "All SEO and workflow checks passed." : `${failed.length} check${failed.length === 1 ? "" : "s"} need attention.`,
  };
  blog.validationReport = report as unknown as Record<string, unknown>;
  blog.stageStatuses.validation = passed ? "completed" : "failed";
  blog.workflowStage = "validation";
  blog.status = passed ? "completed" : "failed";
  await blog.save();
  return { blog, report, urlVerification: urlResults };
}
