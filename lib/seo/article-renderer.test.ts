import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import { draftToArticleHtml, insertCtaIntoHtml, htmlToArticleContent } from "./article-renderer";

const draft = {
  introduction: ["A useful introduction."],
  sections: [{ heading: "First section", blocks: [{ type: "paragraph" as const, text: "Section copy with a natural anchor." }] }],
  conclusion: ["A concise conclusion."],
};

describe("article rendering", () => {
  it("places the CTA after the introduction and before the first H2", () => {
    const html = insertCtaIntoHtml(draftToArticleHtml(draft, "Test title"), "Explore our service");
    const $ = cheerio.load(`<main id="article-root">${html}</main>`);
    const root = $("#article-root");
    const children = root.children().toArray().map((element) => $(element).prop("tagName")?.toLowerCase() || $(element).attr("data-cta"));
    expect(children.indexOf("p")).toBeGreaterThanOrEqual(0);
    expect(root.children("h2").first().prev().attr("data-cta")).toBe("true");
    expect(htmlToArticleContent(html).blocks.some((block) => block.type === "cta")).toBe(true);
  });

  it("preserves hyperlink markup when serializing edited HTML", () => {
    const html = '<h1>Title</h1><p data-paragraph-id="p1">Read <a href="https://en.wikipedia.org/wiki/AI">artificial intelligence</a>.</p>';
    const content = htmlToArticleContent(html);
    expect(content.blocks[1].html).toContain("<a href=");
  });
});
