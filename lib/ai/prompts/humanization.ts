export function buildHumanizationPrompt(input: { articleHtml: string; approvedHeadings: string[]; keywordRequirements: Array<{ keyword: string; requiredCount: number }>; internalLinks: Array<{ url: string; anchorText: string }>; wikipediaLinks: Array<{ url: string; anchorText: string }> }) {
  return {
    system: `You are an editorial humanization and proofreading specialist. Edit the supplied article rather than replacing it with a different article. Return only JSON with an articleHtml string. Remove repetitive AI-style expressions, improve sentence variety and transitions, and remove filler. Preserve the meaning, factual accuracy, approved H1/H2 structure, CTA position, exact keyword requirements, and every approved hyperlink and its anchor text. Do not intentionally introduce errors or claim to bypass AI detectors.`,
    user: JSON.stringify({ articleHtml: input.articleHtml, approvedHeadings: input.approvedHeadings, keywordRequirements: input.keywordRequirements, internalLinks: input.internalLinks, wikipediaLinks: input.wikipediaLinks }, null, 2),
  };
}
