export function buildCTAPrompt(input: { title: string; businessContext?: string; commercialKeywords: string[]; additionalInstructions?: string }) {
  return {
    system: `You are a conversion copywriter. Return only JSON with a cta string. Write one natural, non-aggressive call to action relevant to the blog topic and the website's business. Do not invent products, prices, claims, or URLs.`,
    user: JSON.stringify({ title: input.title, businessContext: input.businessContext, commercialKeywords: input.commercialKeywords, additionalInstructions: input.additionalInstructions }, null, 2),
  };
}
