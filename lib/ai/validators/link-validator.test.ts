import { describe, expect, it } from "vitest";
import { validateArticleLinks } from "./link-validator";

describe("article link validation", () => {
  it("counts hyperlinks rather than plain-text URLs", () => {
    const html = '<h1>Title</h1><p>Visit https://site.test/blog/not-a-link</p><p><a href="https://site.test/blog/one">One</a> <a href="https://site.test/blog/two">Two</a> <a href="https://en.wikipedia.org/wiki/AI">AI</a></p>';
    const result = validateArticleLinks(html, "https://site.test", ["https://site.test/blog/one", "https://site.test/blog/two"], ["https://en.wikipedia.org/wiki/AI"]);
    expect(result.internal).toHaveLength(2);
    expect(result.wikipedia).toHaveLength(1);
    expect(result.passed).toBe(true);
  });

  it("rejects unapproved replacement links even when the count is correct", () => {
    const html = '<a href="https://site.test/blog/one">One</a><a href="https://site.test/blog/unapproved">Two</a><a href="https://en.wikipedia.org/wiki/AI">AI</a>';
    const result = validateArticleLinks(html, "https://site.test", ["https://site.test/blog/one", "https://site.test/blog/two"], ["https://en.wikipedia.org/wiki/AI"]);
    expect(result.checks.find((check) => check.id === "approved-internal-links")?.passed).toBe(false);
  });

  it("rejects a non-Wikipedia link to another domain", () => {
    const html = '<a href="https://other.test/blog/one">One</a><a href="https://site.test/blog/two">Two</a><a href="https://en.wikipedia.org/wiki/AI">AI</a>';
    const result = validateArticleLinks(html, "https://site.test");
    expect(result.checks.find((check) => check.id === "internal-domain")?.passed).toBe(false);
  });
});
