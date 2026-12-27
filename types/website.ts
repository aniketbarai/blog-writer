export type WebsiteAnalysisStatus = "not-started" | "in-progress" | "completed" | "failed";

export type DiscoveredPage = {
  url: string;
  title?: string;
  description?: string;
  headings: string[];
  kind: "home" | "blog" | "page" | "sitemap";
};

export type WebsiteDocument = {
  userId: string;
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
};
