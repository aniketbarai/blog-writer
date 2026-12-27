import * as cheerio from "cheerio";
import TurndownService from "turndown";
import { htmlToText } from "html-to-text";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, ExternalHyperlink } from "docx";
import type { Element } from "domhandler";
import { escapeHtml, sanitizeArticleHtml } from "@/lib/seo/html";

type ExportInput = { title: string; articleHtml: string; slug?: string };

function inlineRuns(node: Element, $: cheerio.CheerioAPI): Array<TextRun | ExternalHyperlink> {
  const runs: Array<TextRun | ExternalHyperlink> = [];
  node.children.forEach((child) => {
    if (child.type === "text") {
      const text = (child as unknown as { data: string }).data;
      if (text) runs.push(new TextRun(text));
      return;
    }
    const element = child as Element;
    const tag = element.name?.toLowerCase();
    if (tag === "a") {
      const href = $(element).attr("href");
      if (href) runs.push(new ExternalHyperlink({ link: href, children: [new TextRun({ text: $(element).text(), style: "Hyperlink" })] }));
      return;
    }
    if (tag === "strong" || tag === "b") {
      runs.push(new TextRun({ text: $(element).text(), bold: true }));
      return;
    }
    if (tag === "em" || tag === "i") {
      runs.push(new TextRun({ text: $(element).text(), italics: true }));
      return;
    }
    runs.push(...inlineRuns(element, $));
  });
  return runs;
}

async function createDocx(input: ExportInput) {
  const $ = cheerio.load(`<main id="article-root">${input.articleHtml}</main>`);
  const root = $("#article-root");
  const children: Paragraph[] = [];
  root.children().each((_, element) => {
    const node = $(element);
    const tag = element.name?.toLowerCase();
    const text = node.text().trim();
    if (!text) return;
    if (tag === "h1" || tag === "h2" || tag === "h3") {
      children.push(new Paragraph({ heading: tag === "h1" ? HeadingLevel.HEADING_1 : tag === "h2" ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3, children: [new TextRun(text)] }));
    } else if (tag === "ul" || tag === "ol") {
      node.find("li").each((__, item) => { children.push(new Paragraph({ bullet: tag === "ul" ? { level: 0 } : undefined, children: [new TextRun($(item).text())] })); });
    } else if (node.attr("data-cta") === "true") {
      children.push(new Paragraph({ children: inlineRuns(element, $) }));
    } else {
      children.push(new Paragraph({ children: inlineRuns(element, $) }));
    }
  });
  const document = new Document({
    creator: "BlogWriter",
    title: input.title,
    sections: [{ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } }, children }],
  });
  return Packer.toBuffer(document);
}

export async function exportArticle(input: ExportInput, format: "html" | "markdown" | "docx" | "txt") {
  const articleHtml = sanitizeArticleHtml(input.articleHtml);
  if (format === "docx") return { body: await createDocx({ ...input, articleHtml }), contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", extension: "docx" };
  if (format === "markdown") {
    const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
    return { body: `# ${input.title}\n\n${turndown.turndown(articleHtml)}`, contentType: "text/markdown; charset=utf-8", extension: "md" };
  }
  if (format === "txt") return { body: htmlToText(articleHtml, { wordwrap: false }), contentType: "text/plain; charset=utf-8", extension: "txt" };
  return { body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(input.title)}</title></head><body><article>${articleHtml}</article></body></html>`, contentType: "text/html; charset=utf-8", extension: "html" };
}
