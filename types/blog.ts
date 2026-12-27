export const WORKFLOW_STAGES = [
  "blog-info",
  "website-analysis",
  "outline",
  "article",
  "cta",
  "links",
  "metadata",
  "humanization",
  "validation",
] as const;

export type WorkflowStage = (typeof WORKFLOW_STAGES)[number];
export type StageStatus = "not-started" | "in-progress" | "awaiting-approval" | "approved" | "completed" | "failed";
export type BlogStatus = "draft" | "in-progress" | "awaiting-approval" | "completed" | "failed";

export type KeywordCategory = "primary" | "commercial";
export type KeywordRequirement = {
  keyword: string;
  category: KeywordCategory;
  requiredCount: number;
};

export type OutlineSnapshot = {
  headings: string[];
  approvedAt?: string | Date;
  snapshotHash?: string;
};

export type ArticleBlock = {
  id: string;
  type: "paragraph" | "heading" | "list" | "cta";
  level?: 1 | 2 | 3;
  text?: string;
  html?: string;
  items?: string[];
  ordered?: boolean;
  sectionId?: string;
};

export type ArticleContent = {
  version: 1;
  blocks: ArticleBlock[];
};

export type LinkApproval = {
  id: string;
  kind: "internal" | "wikipedia";
  title: string;
  url: string;
  anchorText: string;
  paragraphId?: string;
  reason?: string;
  status: "suggested" | "approved" | "rejected";
  approvedAt?: string | Date;
  insertedAt?: string | Date;
};

export type ValidationCheck = {
  id: string;
  label: string;
  passed: boolean;
  actual?: string | number;
  expected?: string | number;
  repairAction?: string;
};

export type ValidationReport = {
  status: "passed" | "failed" | "stale";
  validatedAt: string | Date;
  checks: ValidationCheck[];
  summary: string;
};

export type BlogDocument = {
  userId: string;
  websiteId: string;
  title: string;
  primaryKeywords: string[];
  commercialKeywords: string[];
  keywordRequirements: KeywordRequirement[];
  additionalInstructions?: string;
  generatedOutline?: string[];
  approvedOutline?: OutlineSnapshot;
  articleContent?: ArticleContent;
  articleHtml?: string;
  wordCount: number;
  cta?: { text: string; position: "after-introduction"; approvedAt?: string | Date };
  internalLinks: LinkApproval[];
  externalLinks: LinkApproval[];
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  humanizationStatus: StageStatus;
  proofreadingStatus: StageStatus;
  validationReport?: ValidationReport;
  workflowStage: WorkflowStage;
  stageStatuses: Record<WorkflowStage, StageStatus>;
  status: BlogStatus;
  createdAt: Date;
  updatedAt: Date;
};
