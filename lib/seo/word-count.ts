import type { KeywordRequirement } from "@/types/blog";

export function countWords(text: string): number {
  const withoutUrls = text.replace(/https?:\/\/[^\s]+/gi, " ");
  const words = withoutUrls.trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words.length;
}

export function normalizeForMatching(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function countKeywordOccurrences(text: string, keyword: string): number {
  const normalizedText = normalizeForMatching(text);
  const normalizedKeyword = normalizeForMatching(keyword);
  if (!normalizedText || !normalizedKeyword) return 0;
  const phrase = escapeRegExp(normalizedKeyword).replace(/\s+/g, "\\s+");
  const expression = new RegExp(`(?<![\\p{L}\\p{N}])${phrase}(?![\\p{L}\\p{N}])`, "gu");
  return Array.from(normalizedText.matchAll(expression)).length;
}

export function getKeywordCounts(text: string, requirements: KeywordRequirement[]) {
  return requirements.map((requirement) => {
    const actualCount = countKeywordOccurrences(text, requirement.keyword);
    return { ...requirement, actualCount, matches: actualCount === requirement.requiredCount };
  });
}
