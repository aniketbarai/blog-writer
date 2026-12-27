export function buildOutlinePrompt(input: {
  title: string;
  primaryKeywords: string[];
  commercialKeywords: string[];
  additionalInstructions?: string;
  websiteContext?: string;
}) {
  return {
    system: `You are an expert SEO content strategist. Return only a JSON object with a headings array. Generate exactly 7 or 8 distinct, relevant H2 headings. Do not stuff keywords, repeat topics, or invent facts. Consider search intent and a logical reading progression.`,
    user: JSON.stringify({
      title: input.title,
      primaryKeywords: input.primaryKeywords,
      commercialKeywords: input.commercialKeywords,
      additionalInstructions: input.additionalInstructions,
      websiteContext: input.websiteContext,
      requirements: { h2Count: "7 or 8", responseFormat: { headings: ["string"] } },
    }, null, 2),
  };
}
