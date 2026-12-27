import * as cheerio from "cheerio";
import sanitizeHtml from "sanitize-html";

export const articleSanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags: ["h1", "h2", "h3", "h4", "p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "div", "span"],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    div: ["data-cta"],
    p: ["data-paragraph-id", "data-cta"],
    "*": [],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }, true),
  },
};

export function sanitizeArticleHtml(html: string) {
  return sanitizeHtml(html, articleSanitizeOptions);
}

export function htmlToPlainText(html: string): string {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  $("script, style, noscript, [data-seo-metadata]").remove();
  return $("#article-root").text().replace(/\s+/g, " ").trim();
}

export function getHtmlElements(html: string) {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  return { $, root: $("#article-root") };
}

export function removeCtaFromHtml(html: string) {
  const { $, root } = getHtmlElements(html);
  root.find("[data-cta='true']").remove();
  return sanitizeArticleHtml($.html(root));
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
