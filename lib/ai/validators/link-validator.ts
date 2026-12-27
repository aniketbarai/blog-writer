import { getHtmlElements } from "@/lib/seo/html";
import { safeFetch } from "@/lib/crawling/safe-request";

export type LinkCheck = { id: string; label: string; passed: boolean; actual?: string | number; expected?: string | number; repairAction?: string };

function normalizedHost(value: string) {
  return value.toLowerCase().replace(/^www\./, "");
}

function isWikipediaUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && /(^|\.)wikipedia\.org$/i.test(url.hostname);
  } catch { return false; }
}

export function validateArticleLinks(html: string, websiteUrl: string, approvedInternalUrls: string[] = [], approvedWikipediaUrls: string[] = []) {
  const { $ } = getHtmlElements(html);
  const anchors = $("a[href]").map((_, element) => {
    const anchor = $(element);
    const href = anchor.attr("href") || "";
    let hostname = "";
    try { hostname = new URL(href).hostname; } catch { hostname = ""; }
    return { href, text: anchor.text().trim(), hostname: normalizedHost(hostname) };
  }).get();
  let websiteHost = "";
  try { websiteHost = normalizedHost(new URL(websiteUrl).hostname); } catch { websiteHost = ""; }
  const nonWikipedia = anchors.filter((anchor) => !isWikipediaUrl(anchor.href));
  const internal = nonWikipedia.filter((anchor) => anchor.hostname === websiteHost);
  const wikipedia = anchors.filter((anchor) => isWikipediaUrl(anchor.href));
  const checks: LinkCheck[] = [
    { id: "internal-link-count", label: "Exactly two internal blog hyperlinks", passed: internal.length === 2, actual: internal.length, expected: 2, repairAction: "Approve and insert exactly two internal blog links." },
    { id: "wikipedia-link-count", label: "Exactly one Wikipedia hyperlink", passed: wikipedia.length === 1, actual: wikipedia.length, expected: 1, repairAction: "Approve and insert exactly one relevant Wikipedia link." },
    { id: "anchor-text", label: "Every hyperlink has anchor text", passed: anchors.every((anchor) => anchor.text.length > 0), actual: anchors.filter((anchor) => !anchor.text).length, expected: 0, repairAction: "Add natural anchor text to every link." },
    { id: "internal-domain", label: "Internal URLs belong to the provided website", passed: nonWikipedia.every((anchor) => anchor.hostname === websiteHost), actual: nonWikipedia.filter((anchor) => anchor.hostname !== websiteHost).length, expected: 0, repairAction: "Use only URLs from the provided website." },
    { id: "approved-internal-count", label: "Exactly two approved internal links", passed: approvedInternalUrls.length === 2, actual: approvedInternalUrls.length, expected: 2, repairAction: "Approve exactly two internal links." },
    { id: "approved-wikipedia-count", label: "Exactly one approved Wikipedia link", passed: approvedWikipediaUrls.length === 1, actual: approvedWikipediaUrls.length, expected: 1, repairAction: "Approve exactly one Wikipedia link." },
    { id: "approved-internal-links", label: "Approved internal links are present with no unapproved replacements", passed: approvedInternalUrls.length === 2 && internal.length === 2 && approvedInternalUrls.every((url) => internal.some((anchor) => anchor.href === url)) && internal.every((anchor) => approvedInternalUrls.includes(anchor.href)), actual: approvedInternalUrls.filter((url) => !internal.some((anchor) => anchor.href === url)).length + internal.filter((anchor) => !approvedInternalUrls.includes(anchor.href)).length, expected: 0, repairAction: "Reinsert the approved internal links and remove unapproved replacements." },
    { id: "approved-wikipedia-links", label: "The approved Wikipedia link is present with no unapproved replacements", passed: approvedWikipediaUrls.length === 1 && wikipedia.length === 1 && approvedWikipediaUrls.every((url) => wikipedia.some((anchor) => anchor.href === url)) && wikipedia.every((anchor) => approvedWikipediaUrls.includes(anchor.href)), actual: approvedWikipediaUrls.filter((url) => !wikipedia.some((anchor) => anchor.href === url)).length + wikipedia.filter((anchor) => !approvedWikipediaUrls.includes(anchor.href)).length, expected: 0, repairAction: "Reinsert the approved Wikipedia link and remove unapproved replacements." },
    { id: "placeholder-links", label: "No placeholder links", passed: anchors.every((anchor) => anchor.href && !/^(#|javascript:)/i.test(anchor.href) && !/example\.(com|org)|localhost/i.test(anchor.href)), actual: anchors.filter((anchor) => !anchor.href || /^(#|javascript:)/i.test(anchor.href) || /example\.(com|org)|localhost/i.test(anchor.href)).length, expected: 0, repairAction: "Replace placeholder or invalid destinations." },
  ];
  return { checks, anchors, internal, wikipedia, passed: checks.every((check) => check.passed) };
}

export async function verifyLinkUrl(url: string, timeoutMs = 12_000): Promise<boolean> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const response = await safeFetch(parsed.toString(), { timeoutMs, maxBytes: 2_000_000 });
    return response.status >= 200 && response.status < 400;
  } catch { return false; }
}
