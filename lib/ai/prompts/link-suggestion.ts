export function buildLinkPrompt(input: {
  title: string;
  articleText: string;
  discoveredInternalUrls: Array<{ url: string; title?: string; description?: string }>;
  wikipediaCandidates: Array<{ url: string; title: string; description?: string }>;
} ) {
  return {
    system: `You are an editorial linking specialist. Return only JSON with internalLinks (exactly 2 items) and wikipediaLink (one item). Each item must contain title, url, anchorText, paragraphId, and reason. Use only supplied internal URLs. Use only a supplied verified Wikipedia candidate. Anchor text must fit naturally in the article. Do not invent URLs or add unrelated links.`,
    user: JSON.stringify({ title: input.title, articleText: input.articleText, discoveredInternalUrls: input.discoveredInternalUrls, wikipediaCandidates: input.wikipediaCandidates }, null, 2),
  };
}
