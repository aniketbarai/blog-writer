import { model, models, Schema, type Model, type Types } from "mongoose";
import type { BlogStatus, KeywordCategory, LinkApproval, StageStatus, WorkflowStage } from "@/types/blog";

export interface IBlog {
  userId: Types.ObjectId;
  websiteId: Types.ObjectId;
  title: string;
  primaryKeywords: string[];
  commercialKeywords: string[];
  keywordRequirements: Array<{ keyword: string; category: KeywordCategory; requiredCount: number }>;
  additionalInstructions?: string;
  generatedOutline?: string[];
  approvedOutline?: { headings: string[]; approvedAt?: Date; snapshotHash?: string };
  articleContent?: Record<string, unknown>;
  articleHtml?: string;
  wordCount: number;
  cta?: { text: string; position: "after-introduction"; approvedAt?: Date };
  internalLinks: LinkApproval[];
  externalLinks: LinkApproval[];
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  humanizationStatus: StageStatus;
  proofreadingStatus: StageStatus;
  validationReport?: Record<string, unknown>;
  workflowStage: WorkflowStage;
  stageStatuses: Record<WorkflowStage, StageStatus>;
  status: BlogStatus;
  createdAt: Date;
  updatedAt: Date;
}

const KeywordRequirementSchema = new Schema(
  {
    keyword: { type: String, required: true, trim: true },
    category: { type: String, enum: ["primary", "commercial"], required: true },
    requiredCount: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const LinkSchema = new Schema<LinkApproval>(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: ["internal", "wikipedia"], required: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    anchorText: { type: String, required: true },
    paragraphId: String,
    reason: String,
    status: { type: String, enum: ["suggested", "approved", "rejected"], default: "suggested" },
    approvedAt: Date,
    insertedAt: Date,
  },
  { _id: false },
);

const initialStageStatuses = (): Record<WorkflowStage, StageStatus> => ({
  "blog-info": "completed",
  "website-analysis": "not-started",
  outline: "not-started",
  article: "not-started",
  cta: "not-started",
  links: "not-started",
  metadata: "not-started",
  humanization: "not-started",
  validation: "not-started",
});

const BlogSchema = new Schema<IBlog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true, index: true },
    title: { type: String, required: true, trim: true },
    primaryKeywords: { type: [String], default: [] },
    commercialKeywords: { type: [String], default: [] },
    keywordRequirements: { type: [KeywordRequirementSchema], default: [] },
    additionalInstructions: String,
    generatedOutline: { type: [String], default: [] },
    approvedOutline: {
      headings: { type: [String], default: [] },
      approvedAt: Date,
      snapshotHash: String,
    },
    articleContent: Schema.Types.Mixed,
    articleHtml: String,
    wordCount: { type: Number, default: 0, min: 0 },
    cta: { type: Schema.Types.Mixed, default: undefined },
    internalLinks: { type: [LinkSchema], default: [] },
    externalLinks: { type: [LinkSchema], default: [] },
    slug: String,
    metaTitle: String,
    metaDescription: String,
    humanizationStatus: { type: String, enum: ["not-started", "in-progress", "awaiting-approval", "approved", "completed", "failed"], default: "not-started" },
    proofreadingStatus: { type: String, enum: ["not-started", "in-progress", "awaiting-approval", "approved", "completed", "failed"], default: "not-started" },
    validationReport: Schema.Types.Mixed,
    workflowStage: {
      type: String,
      enum: ["blog-info", "website-analysis", "outline", "article", "cta", "links", "metadata", "humanization", "validation"],
      default: "website-analysis",
    },
    stageStatuses: { type: Schema.Types.Mixed, default: initialStageStatuses },
    status: { type: String, enum: ["draft", "in-progress", "awaiting-approval", "completed", "failed"], default: "draft", index: true },
  },
  { timestamps: true },
);

BlogSchema.index({ userId: 1, createdAt: -1 });
BlogSchema.index({ userId: 1, status: 1, updatedAt: -1 });
BlogSchema.index({ websiteId: 1, createdAt: -1 });

export const Blog = (models.Blog as Model<IBlog>) || model<IBlog>("Blog", BlogSchema);
