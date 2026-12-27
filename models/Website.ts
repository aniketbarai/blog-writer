import { model, models, Schema, type Model, type Types } from "mongoose";
import type { WebsiteAnalysisStatus, DiscoveredPage } from "@/types/website";

export interface IWebsite {
  userId: Types.ObjectId;
  websiteUrl: string;
  domain: string;
  websiteTitle?: string;
  discoveredBlogUrls: string[];
  discoveredPages: DiscoveredPage[];
  sitemapUrls: string[];
  robotsTxt?: string;
  businessContext?: Record<string, unknown>;
  analysisStatus: WebsiteAnalysisStatus;
  lastAnalyzedAt?: Date;
  crawlErrors: string[];
  createdAt: Date;
  updatedAt: Date;
}

const DiscoveredPageSchema = new Schema<DiscoveredPage>(
  {
    url: { type: String, required: true },
    title: String,
    description: String,
    headings: { type: [String], default: [] },
    kind: { type: String, enum: ["home", "blog", "page", "sitemap"], default: "page" },
  },
  { _id: false },
);

const WebsiteSchema = new Schema<IWebsite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    websiteUrl: { type: String, required: true, trim: true },
    domain: { type: String, required: true, lowercase: true, index: true },
    websiteTitle: String,
    discoveredBlogUrls: { type: [String], default: [] },
    discoveredPages: { type: [DiscoveredPageSchema], default: [] },
    sitemapUrls: { type: [String], default: [] },
    robotsTxt: String,
    businessContext: { type: Schema.Types.Mixed },
    analysisStatus: { type: String, enum: ["not-started", "in-progress", "completed", "failed"], default: "not-started" },
    lastAnalyzedAt: Date,
    crawlErrors: { type: [String], default: [] },
  },
  { timestamps: true },
);

WebsiteSchema.index({ userId: 1, domain: 1 }, { unique: true });
WebsiteSchema.index({ userId: 1, createdAt: -1 });

export const Website = (models.Website as Model<IWebsite>) || model<IWebsite>("Website", WebsiteSchema);
