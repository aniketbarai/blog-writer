import * as cheerio from "cheerio";
import { sanitizeArticleHtml } from "./html";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function anchorHtml(url: string, anchorText: string) {
  const href = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const text = anchorText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
}

export function insertLinkIntoHtml(html: string, input: { url: string; anchorText: string; paragraphId?: string; previousUrl?: string; previousAnchorText?: string }) {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  const root = $("#article-root");
  const anchor = anchorHtml(input.url, input.anchorText);
  if (input.previousUrl) {
    let replaced = false;
    root.find("a").filter((_, element) => $(element).attr("href") === input.previousUrl).each((_, element) => {
      if (replaced) return;
      $(element).replaceWith(anchor);
      replaced = true;
    });
    if (replaced) return sanitizeArticleHtml($.html(root));
  }
  root.find(`a[href=${JSON.stringify(input.url)}]`).each((_, element) => { $(element).replaceWith($(element).contents()); });
  let target = input.paragraphId ? root.find(`[data-paragraph-id=${JSON.stringify(input.paragraphId)}]`).first() : $();
  if (!target.length) target = root.find("p").not("[data-cta='true']").first();
  if (!target.length) throw new Error("No article paragraph is available for this link");
  const paragraphHtml = target.html() || "";
  const escapedAnchorText = input.anchorText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const expression = new RegExp(escapeRegExp(escapedAnchorText), "i");
  if (expression.test(paragraphHtml)) target.html(paragraphHtml.replace(expression, anchor));
  else target.append(` ${anchor}`);
  return sanitizeArticleHtml($.html(root));
}

export function removeLinkFromHtml(html: string, url: string) {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  const root = $("#article-root");
  root.find("a").filter((_, element) => $(element).attr("href") === url).each((_, element) => { $(element).replaceWith($(element).contents()); });
  return sanitizeArticleHtml($.html(root));
}

export function removeAllLinksFromHtml(html: string) {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  const root = $("#article-root");
  root.find("a").each((_, element) => { $(element).replaceWith($(element).contents()); });
  return sanitizeArticleHtml($.html(root));
}
