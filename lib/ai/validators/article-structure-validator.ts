import { getHtmlElements, htmlToPlainText } from "@/lib/seo/html";
import { countWords, getKeywordCounts, normalizeForMatching } from "@/lib/seo/word-count";
import type { KeywordRequirement } from "@/types/blog";
import type { LinkCheck } from "./link-validator";

export function validateArticleStructure(input: {
  html: string;
  approvedHeadings: string[];
  keywordRequirements: KeywordRequirement[];
  ctaText?: string;
  /** Used when checking a draft before the CTA stage has run. */
  ctaRequired?: boolean;
  title?: string;
}) {
  const { $, root } = getHtmlElements(input.html);
  const h1s = $("h1").map((_, element) => $(element).text().trim()).get();
  const h2s = $("h2").map((_, element) => $(element).text().trim()).get();
  const text = htmlToPlainText(input.html);
  const wordCount = countWords(text);
  const keywordCounts = getKeywordCounts(text, input.keywordRequirements);
  const siblings = root.children().toArray();
  const firstH2 = root.children("h2").first();
  const ctaElements = $("[data-cta='true']");
  const expectedCta = input.ctaText ? normalizeForMatching(input.ctaText) : "";
  const cta = expectedCta
    ? ctaElements.filter((_, element) => normalizeForMatching($(element).text()) === expectedCta).first()
    : $();
  const ctaIndex = cta.length ? siblings.findIndex((element) => element === cta.get(0)) : -1;
  const h2Index = firstH2.length ? siblings.findIndex((element) => element === firstH2.get(0)) : -1;
  const hasIntroduction = ctaIndex > 0 && siblings.slice(0, ctaIndex).some((element) => {
    const node = $(element);
    return node.is("p") && node.attr("data-cta") !== "true" && node.text().trim().length > 0;
  });
  const ctaBeforeFirstH2 = input.ctaRequired !== false && ctaElements.length === 1 && cta.length === 1 && ctaIndex >= 0 && h2Index === ctaIndex + 1 && hasIntroduction;
  const checks: LinkCheck[] = [
    { id: "word-count", label: "Article is 1,100–1,200 words", passed: wordCount >= 1100 && wordCount <= 1200, actual: wordCount, expected: "1,100–1,200", repairAction: "Revise the article to reach the required length without sacrificing readability." },
    { id: "h1-count", label: "Exactly one H1 using the approved title", passed: h1s.length === 1 && (!input.title || h1s[0] === input.title), actual: h1s.length, expected: 1, repairAction: "Keep exactly one H1 using the approved title." },
    { id: "approved-h2", label: "All approved H2 headings are present in order", passed: JSON.stringify(h2s) === JSON.stringify(input.approvedHeadings), actual: h2s.length, expected: input.approvedHeadings.length, repairAction: "Restore the approved outline without silently changing headings." },
    ...keywordCounts.map((keyword) => ({ id: `keyword-${keyword.category}-${keyword.keyword}`, label: `${keyword.category === "primary" ? "Primary" : "Commercial"} keyword: ${keyword.keyword}`, passed: keyword.matches, actual: keyword.actualCount, expected: keyword.requiredCount, repairAction: "Revise the article or explicitly confirm a keyword requirement change." })),
    { id: "cta-position", label: "CTA appears immediately after the introduction", passed: input.ctaRequired === false ? true : ctaBeforeFirstH2, actual: input.ctaRequired === false ? "not required yet" : ctaBeforeFirstH2 ? "correct" : "missing or misplaced", expected: "after introduction, before first H2", repairAction: "Move the CTA to the required position." },
  ];
  return { wordCount, keywordCounts, checks, passed: checks.every((check) => check.passed) };
}
