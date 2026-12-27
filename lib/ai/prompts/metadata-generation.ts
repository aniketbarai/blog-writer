export function buildMetadataPrompt(input: { title: string; primaryKeywords: string[]; articleText: string }) {
  return {
    system: `You are an SEO metadata specialist. Return only JSON with slug, metaTitle, and metaDescription. The slug must be lowercase, hyphen-separated, short, readable, and primary-keyword focused. Meta title should naturally include a primary keyword and be approximately 50–60 characters. Meta description should naturally include a primary keyword, accurately summarize the article, encourage clicks, and be approximately 140–160 characters. Never invent facts or use misleading claims.`,
  user: JSON.stringify({ title: input.title, primaryKeywords: input.primaryKeywords, articleText: input.articleText.slice(0, 12000) }, null, 2),
  };
}
