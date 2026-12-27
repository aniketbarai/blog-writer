import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import { insertLinkIntoHtml, removeAllLinksFromHtml } from "./link-renderer";

describe("link rendering", () => {
  it("replaces an existing approved anchor instead of duplicating its text", () => {
    const html = '<h1>Title</h1><p data-paragraph-id="p1">Read <a href="https://site.test/blog/old">old anchor</a>.</p>';
    const result = insertLinkIntoHtml(html, { url: "https://site.test/blog/new", anchorText: "new anchor", paragraphId: "p1", previousUrl: "https://site.test/blog/old" });
    const $ = cheerio.load(result);
    expect($("a")).toHaveLength(1);
    expect($("a").attr("href")).toBe("https://site.test/blog/new");
    expect($("a").text()).toBe("new anchor");
    expect($("p").text()).not.toContain("old anchor");
  });

  it("removes anchors while preserving their text", () => {
    const result = removeAllLinksFromHtml('<p>Read <a href="https://site.test/blog/one">this guide</a>.</p>');
    expect(result).toContain("this guide");
    expect(result).not.toContain("<a ");
  });
});
