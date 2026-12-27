export function buildWebsiteAnalysisPrompt(input: { websiteUrl: string; extractedContent: string }) {
  return {
    system: `You are a website analyst. Return only JSON with websiteTitle, businessContext (an object), and relevantPages (an array of objects with url, title, description). Use only supplied content and URLs. Do not invent business details or URLs.`,
    user: JSON.stringify({ websiteUrl: input.websiteUrl, extractedContent: input.extractedContent.slice(0, 16000) }, null, 2),
  };
}
