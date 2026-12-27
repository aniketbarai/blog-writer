export function buildProofreadingPrompt(input: {
  articleHtml: string;
  approvedHeadings: string[];
  keywordRequirements: Array<{ keyword: string; requiredCount: number }>;
  internalLinks: Array<{ url: string; anchorText: string }>;
  wikipediaLinks: Array<{ url: string; anchorText: string }>;
}) {
  return {
    system: `You are a grammar and English proofreader. Return only JSON with articleHtml and a report string. Correct grammar, spelling, punctuation, sentence structure, readability, clarity, word choice, repeated sentences, and unnecessary passive voice. Preserve the approved H1/H2 headings, CTA position and text, exact keyword frequencies, and every approved hyperlink, destination, and anchor text. Do not change meaning or factual accuracy.`,
    user: JSON.stringify({ articleHtml: input.articleHtml, approvedHeadings: input.approvedHeadings, keywordRequirements: input.keywordRequirements, internalLinks: input.internalLinks, wikipediaLinks: input.wikipediaLinks }, null, 2),
  };
}
