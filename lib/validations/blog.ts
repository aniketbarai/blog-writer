import { z } from "zod";
import { httpUrlSchema, keywordSchema, objectIdSchema } from "./common";

const keywordInputSchema = z.object({
  keyword: keywordSchema,
  requiredCount: z.number().int().min(0).max(100),
});

export const blogInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  primaryKeywords: z.array(keywordInputSchema).min(1, "Add at least one primary keyword").max(20),
  commercialKeywords: z.array(keywordInputSchema).max(20),
  websiteUrl: httpUrlSchema,
  additionalInstructions: z.string().trim().max(5000).optional().or(z.literal("")),
});

export const blogPatchSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  primaryKeywords: z.array(keywordInputSchema).min(1, "Add at least one primary keyword").max(20).optional(),
  commercialKeywords: z.array(keywordInputSchema).max(20).optional(),
  additionalInstructions: z.string().trim().max(5000).optional().or(z.literal("")),
  websiteUrl: httpUrlSchema.optional(),
  articleHtml: z.string().max(2_000_000).optional(),
  cta: z.object({ text: z.string().trim().min(1).max(1000) }).optional(),
  slug: z.string().trim().max(200).optional(),
  metaTitle: z.string().trim().max(300).optional(),
  metaDescription: z.string().trim().max(1000).optional(),
}).strict();

export const outlineApproveSchema = z.object({
  headings: z.array(z.string().trim().min(1).max(240)).min(7).max(8),
});

export const outlineUpdateSchema = z.object({
  headings: z.array(z.string().trim().min(1).max(240)).min(1).max(20),
});

export const articlePatchSchema = z.object({
  articleHtml: z.string().max(2_000_000),
});

export const ctaPatchSchema = z.object({ text: z.string().trim().min(1).max(1000) });

export const linkApproveSchema = z.object({
  linkId: z.string().min(1),
  status: z.enum(["approved", "rejected"]),
  url: httpUrlSchema.optional(),
  anchorText: z.string().trim().min(1).max(300).optional(),
  title: z.string().trim().min(1).max(300).optional(),
  paragraphId: z.string().max(200).optional(),
});

export const metadataPatchSchema = z.object({
  slug: z.string().trim().max(200).optional(),
  metaTitle: z.string().trim().max(300).optional(),
  metaDescription: z.string().trim().max(1000).optional(),
}).strict();

export const exportSchema = z.object({ format: z.enum(["html", "markdown", "docx", "txt"]) });
export const blogIdSchema = z.object({ id: objectIdSchema });
