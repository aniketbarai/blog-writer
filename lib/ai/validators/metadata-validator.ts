import { countKeywordOccurrences } from "@/lib/seo/word-count";

export type MetadataCheck = { id: string; label: string; passed: boolean; actual?: string | number; expected?: string | number; repairAction?: string };

export function validateMetadata(input: { slug?: string; metaTitle?: string; metaDescription?: string; primaryKeywords?: string[] }) {
  const slugValid = !!input.slug &&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug);
  const checks: MetadataCheck[] = [
    { id: "slug", label: "Slug is generated and readable", passed: slugValid, actual: input.slug?.length || 0, expected: "lowercase-hyphen-separated", repairAction: "Generate a lowercase, hyphen-separated slug." },
    { id: "meta-title", label: "Meta title is present", passed: !!input.metaTitle?.trim(), actual: input.metaTitle?.length || 0, expected: "approximately 50–60 characters", repairAction: "Add an SEO-friendly meta title." },
    { id: "meta-description", label: "Meta description is present", passed: !!input.metaDescription?.trim(), actual: input.metaDescription?.length || 0, expected: "approximately 140–160 characters", repairAction: "Add an accurate meta description." },
  ];
  if (input.primaryKeywords?.length) {
    const titleHasKeyword = input.primaryKeywords.some((keyword) => countKeywordOccurrences(input.metaTitle || "", keyword) > 0);
    const descriptionHasKeyword = input.primaryKeywords.some((keyword) => countKeywordOccurrences(input.metaDescription || "", keyword) > 0);
    checks.push(
      { id: "meta-title-keyword", label: "Meta title naturally includes a primary keyword", passed: titleHasKeyword, actual: titleHasKeyword ? "yes" : "no", expected: "primary keyword", repairAction: "Include a primary keyword naturally in the meta title." },
      { id: "meta-description-keyword", label: "Meta description naturally includes a primary keyword", passed: descriptionHasKeyword, actual: descriptionHasKeyword ? "yes" : "no", expected: "primary keyword", repairAction: "Include a primary keyword naturally in the meta description." },
    );
  }
  return { checks, passed: checks.every((check) => check.passed) };
}
