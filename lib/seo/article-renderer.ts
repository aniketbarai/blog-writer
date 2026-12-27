import * as cheerio from "cheerio";
import { randomUUID } from "node:crypto";
import type { ArticleContent, ArticleBlock } from "@/types/blog";
import { escapeHtml, sanitizeArticleHtml } from "./html";

export type ArticleDraft = {
  introduction: string[];
  sections: Array<{ heading: string; blocks: Array<{ type: "paragraph"; text: string } | { type: "heading"; level: 3; text: string } | { type: "list"; items: string[]; ordered?: boolean }> }>;
  conclusion: string[];
};

function paragraph(text: string, id?: string) {
  return `<p${id ? ` data-paragraph-id="${escapeHtml(id)}"` : ""}>${escapeHtml(text)}</p>`;
}

export function draftToArticleHtml(draft: ArticleDraft, title: string) {
  const parts: string[] = [`<h1>${escapeHtml(title)}</h1>`];
  draft.introduction.forEach((text, index) => parts.push(paragraph(text, `intro-${index + 1}`)));
  draft.sections.forEach((section, sectionIndex) => {
    parts.push(`<h2>${escapeHtml(section.heading)}</h2>`);
    section.blocks.forEach((block, blockIndex) => {
      const id = `section-${sectionIndex + 1}-block-${blockIndex + 1}`;
      if (block.type === "paragraph") parts.push(paragraph(block.text, id));
      if (block.type === "heading") parts.push(`<h3>${escapeHtml(block.text)}</h3>`);
      if (block.type === "list") {
        const tag = block.ordered ? "ol" : "ul";
        parts.push(`<${tag}>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${tag}>`);
      }
    });
  });
  draft.conclusion.forEach((text, index) => parts.push(paragraph(text, `conclusion-${index + 1}`)));
  return sanitizeArticleHtml(parts.join(""));
}

export function draftToArticleContent(draft: ArticleDraft, title: string): ArticleContent {
  const blocks: ArticleBlock[] = [{ id: randomUUID(), type: "heading", level: 1, text: title, html: `<h1>${escapeHtml(title)}</h1>` }];
  draft.introduction.forEach((text) => blocks.push({ id: randomUUID(), type: "paragraph", text, html: paragraph(text) }));
  draft.sections.forEach((section) => {
    blocks.push({ id: randomUUID(), type: "heading", level: 2, text: section.heading, html: `<h2>${escapeHtml(section.heading)}</h2>` });
    section.blocks.forEach((block) => {
      if (block.type === "paragraph") blocks.push({ id: randomUUID(), type: "paragraph", text: block.text, html: paragraph(block.text) });
      if (block.type === "heading") blocks.push({ id: randomUUID(), type: "heading", level: 3, text: block.text, html: `<h3>${escapeHtml(block.text)}</h3>` });
      if (block.type === "list") blocks.push({ id: randomUUID(), type: "list", items: block.items, ordered: block.ordered, html: `<${block.ordered ? "ol" : "ul"}>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${block.ordered ? "ol" : "ul"}>` });
    });
  });
  draft.conclusion.forEach((text) => blocks.push({ id: randomUUID(), type: "paragraph", text, html: paragraph(text) }));
  return { version: 1, blocks };
}

export function insertCtaIntoHtml(html: string, ctaText: string) {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  const root = $("#article-root");
  root.find("[data-cta='true']").remove();
  const firstH2 = root.children("h2").first();
  if (!firstH2.length) throw new Error("The article must contain an H2 before a CTA can be inserted");
  const cta = `<p data-cta="true">${escapeHtml(ctaText)}</p>`;
  firstH2.before(cta);
  return sanitizeArticleHtml($.html(root));
}

export function htmlToArticleContent(html: string): ArticleContent {
  const $ = cheerio.load(`<main id="article-root">${html}</main>`);
  const root = $("#article-root");
  const blocks: ArticleBlock[] = [];
  root.children().each((_, element) => {
    const node = $(element);
    const tag = element.tagName?.toLowerCase();
    const text = node.text().trim();
    if (!text && !node.find("img").length) return;
    const id = node.attr("data-paragraph-id") || randomUUID();
    if (node.attr("data-cta") === "true") {
      blocks.push({ id, type: "cta", text, html: node.toString() });
    } else if (tag === "h1" || tag === "h2" || tag === "h3") {
      const level = tag === "h1" ? 1 : tag === "h2" ? 2 : 3;
      blocks.push({ id, type: "heading", level: level as 1 | 2 | 3, text, html: node.toString() });
    } else if (tag === "ul" || tag === "ol") {
      blocks.push({ id, type: "list", items: node.find("li").map((__, item) => $(item).text().trim()).get(), ordered: tag === "ol", html: node.toString() });
    } else {
      blocks.push({ id, type: "paragraph", text, html: node.toString() });
    }
  });
  return { version: 1, blocks };
}

export function articleContentToHtml(content: ArticleContent) {
  return sanitizeArticleHtml(content.blocks.map((block) => block.html || (block.text ? `<p>${escapeHtml(block.text)}</p>` : "")).join(""));
}
