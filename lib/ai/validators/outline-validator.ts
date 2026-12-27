import { z } from "zod";

export const outlineResponseSchema = z.object({
  headings: z.array(z.string().trim().min(1, "Heading cannot be empty").max(240)).min(7).max(8),
});

export function validateOutlineResponse(value: unknown): string[] {
  const parsed = outlineResponseSchema.parse(value);
  const normalized = parsed.headings.map((heading) => heading.replace(/\s+/g, " ").trim());
  const unique = new Set(normalized.map((heading) => heading.toLocaleLowerCase()));
  if (unique.size !== normalized.length) throw new Error("Outline contains duplicate headings");
  if (normalized.some((heading) => !/[\p{L}\p{N}]/u.test(heading))) throw new Error("Outline contains an empty heading");
  return normalized;
}
