import { z } from "zod";

const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().min(1) }),
  z.object({ type: z.literal("heading"), level: z.literal(3), text: z.string().min(1) }),
  z.object({ type: z.literal("list"), items: z.array(z.string().min(1)).min(1), ordered: z.boolean().optional() }),
]);

export const articleDraftSchema = z.object({
  introduction: z.array(z.string().min(1)).min(1),
  sections: z.array(z.object({
    heading: z.string().min(1),
    blocks: z.array(blockSchema).min(1),
  })).min(7).max(8),
  conclusion: z.array(z.string().min(1)).min(1),
});

export function validateArticleDraft(value: unknown, approvedHeadings: string[]) {
  const parsed = articleDraftSchema.parse(value);
  const headings = parsed.sections.map((section) => section.heading);
  if (JSON.stringify(headings) !== JSON.stringify(approvedHeadings)) {
    throw new Error("Article sections do not match the approved outline");
  }
  return parsed;
}
