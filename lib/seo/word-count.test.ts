import { describe, expect, it } from "vitest";
import { countKeywordOccurrences, countWords, getKeywordCounts } from "./word-count";

describe("SEO text metrics", () => {
  it("counts visible words and excludes URLs", () => {
    expect(countWords("Hello world https://example.com/a-b-c")).toBe(2);
    expect(countWords("One, two; three!")).toBe(3);
  });

  it("matches whole phrases case-insensitively with punctuation handling", () => {
    const text = "AI development, AI-development tools. Said AI development again. Artificial intelligence is different.";
    expect(countKeywordOccurrences(text, "ai development")).toBe(3);
    expect(countKeywordOccurrences(text, "AI")).toBe(3);
    expect(countKeywordOccurrences(text, "development tools")).toBe(1);
  });

  it("returns required and actual counts for every keyword", () => {
    const result = getKeywordCounts("alpha beta alpha", [{ keyword: "alpha", category: "primary", requiredCount: 2 }]);
    expect(result[0]).toMatchObject({ actualCount: 2, matches: true });
  });
});
