import { describe, expect, it } from "vitest";
import { validateArticleStructure } from "./article-structure-validator";

const input = {
  approvedHeadings: ["Section"],
  keywordRequirements: [],
  title: "Title",
};

describe("article structure validation", () => {
  it("requires the CTA to be the last element before the first H2", () => {
    const valid = validateArticleStructure({ ...input, html: '<h1>Title</h1><p>Introduction</p><p data-cta="true">Buy now</p><h2>Section</h2>', ctaText: "Buy now" });
    const misplaced = validateArticleStructure({ ...input, html: '<h1>Title</h1><p data-cta="true">Buy now</p><p>Introduction</p><h2>Section</h2>', ctaText: "Buy now" });
    expect(valid.checks.find((check) => check.id === "cta-position")?.passed).toBe(true);
    expect(misplaced.checks.find((check) => check.id === "cta-position")?.passed).toBe(false);
  });

  it("checks the H1 text against the approved title", () => {
    const result = validateArticleStructure({ ...input, html: '<h1>Different title</h1><p>Introduction</p><h2>Section</h2>', ctaRequired: false });
    expect(result.checks.find((check) => check.id === "h1-count")?.passed).toBe(false);
  });
});
