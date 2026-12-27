export function buildArticlePrompt(input: {
  title: string;
  primaryKeywords: string[];
  commercialKeywords: string[];
  keywordRequirements: Array<{ keyword: string; category: "primary" | "commercial"; requiredCount: number }>;
  approvedHeadings: string[];
  websiteContext?: string;
  additionalInstructions?: string;
  targetWordCount?: number;
}) {
  return {
    system: `You are an expert SEO writer. Write a useful, natural, professional article in English. Return only JSON in this shape: { "introduction": ["paragraph", ...], "sections": [{ "heading": "approved H2", "blocks": [{ "type": "paragraph", "text": "..." }, { "type": "heading", "level": 3, "text": "..." }, { "type": "list", "items": ["..."], "ordered": false }] }], "conclusion": ["paragraph", ...] }. Include exactly one H1 using the supplied title in your internal planning, but do not add an H1 field. The introduction must be engaging and the conclusion must not be generic. Target 1,150 words and stay within 1,100–1,200 words. Use every approved H2 exactly once and in the supplied order. Place the CTA later in the workflow; do not write a CTA. Follow each keyword's exact frequency; do not stuff keywords.`,
    user: JSON.stringify({
      title: input.title,
      primaryKeywords: input.primaryKeywords,
      commercialKeywords: input.commercialKeywords,
      keywordRequirements: input.keywordRequirements,
      approvedHeadings: input.approvedHeadings,
      websiteContext: input.websiteContext,
      additionalInstructions: input.additionalInstructions,
      targetWordCount: input.targetWordCount || 1150,
      acceptableWordRange: [1100, 1200],
    }, null, 2),
  };
}
