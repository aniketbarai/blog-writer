import * as cheerio from "cheerio";
import { XMLParser } from "fast-xml-parser";
import { safeFetch } from "./safe-request";
import { robotsAllows } from "./robots";
import type { DiscoveredPage } from "@/types/website";

const MAX_SITEMAPS = 5;
const MAX_SITEMAP_URLS = 100;
const MAX_PAGES = 8;

function sameSite(url: string, domain: string) {
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return hostname === domain.toLowerCase().replace(/^www\./, "");
  } catch { return false; }
}

function normalizeUrl(value: string, base: string) {
  try {
    const url = new URL(value, base);
    url.hash = "";
    return url.toString();
  } catch { return null; }
}

function extractPage(html: string, url: string, kind: DiscoveredPage["kind"] = "page"): DiscoveredPage {
  const $ = cheerio.load(html);
  const title = $("title").first().text().trim() || $("meta[property='og:title']").attr("content")?.trim();
  const description = $("meta[name='description']").attr("content")?.trim() || $("meta[property='og:description']").attr("content")?.trim();
  const headings = $("h1, h2, h3").map((_, element) => $(element).text().replace(/\s+/g, " ").trim()).get().filter(Boolean).slice(0, 30);
  return { url, title, description, headings, kind };
}

async function getSitemapUrls(sitemapUrl: string, domain: string, visited = new Set<string>()): Promise<string[]> {
  if (visited.size >= MAX_SITEMAPS || visited.has(sitemapUrl)) return [];
  visited.add(sitemapUrl);
  try {
    const response = await safeFetch(sitemapUrl, { maxBytes: 2_000_000 });
    if (response.status !== 200) return [];
    const parser = new XMLParser({ ignoreAttributes: false });
    const parsed = parser.parse(response.body) as Record<string, unknown>;
    const root = (parsed.sitemapindex || parsed.urlset) as { sitemap?: unknown; url?: unknown } | undefined;
    if (!root) return [];
    const entries = root.sitemap || root.url;
    const list = Array.isArray(entries) ? entries : entries ? [entries] : [];
    const urls: string[] = [];
    for (const entry of list) {
      if (typeof entry !== "object" || entry === null) continue;
      const record = entry as { loc?: unknown };
      if (typeof record.loc !== "string") continue;
      const location = record.loc.trim();
      if (location.includes("sitemap") && location.endsWith(".xml")) {
        urls.push(...await getSitemapUrls(location, domain, visited));
      } else if (sameSite(location, domain)) urls.push(location);
      if (urls.length >= MAX_SITEMAP_URLS) break;
    }
    return urls.slice(0, MAX_SITEMAP_URLS);
  } catch { return []; }
}

function looksLikeArticle(url: string) {
  return /\/(blog|articles?|posts?|news|resources?)(\/|$)/i.test(new URL(url).pathname);
}

export async function analyzeWebsite(inputUrl: string) {
  const homepage = new URL(inputUrl);
  homepage.hash = "";
  const domain = homepage.hostname.toLowerCase().replace(/^www\./, "");
  const errors: string[] = [];
  const pages: DiscoveredPage[] = [];
  const sitemapUrls: string[] = [];
  let robotsTxt: string | undefined;
  let websiteTitle = "";
  let businessContext: Record<string, unknown> = {};

  try {
    const robotsResponse = await safeFetch(new URL("/robots.txt", homepage).toString(), { maxBytes: 200_000 });
    if (robotsResponse.status === 200) robotsTxt = robotsResponse.body.slice(0, 100_000);
  } catch { /* robots.txt is optional */ }

  let homepageResponse;
  try { homepageResponse = await safeFetch(homepage.toString()); }
  catch (error) { throw new Error(error instanceof Error ? error.message : "The website is not reachable"); }
  if (homepageResponse.status < 200 || homepageResponse.status >= 400) throw new Error(`The website returned HTTP ${homepageResponse.status}`);
  if (!robotsAllows(robotsTxt, homepage.toString())) throw new Error("robots.txt does not allow this page to be analyzed");
  const homepagePage = extractPage(homepageResponse.body, homepageResponse.url, "home");
  pages.push(homepagePage);
  websiteTitle = homepagePage.title || domain;
  const $ = cheerio.load(homepageResponse.body);
  const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, 12_000);
  businessContext = { websiteTitle, description: homepagePage.description || "", headings: homepagePage.headings, excerpt: text.slice(0, 4000) };

  const robotsSitemaps = robotsTxt ? Array.from(robotsTxt.matchAll(/^\s*sitemap:\s*(\S+)/gim)).map((match) => match[1]) : [];
  const sitemapCandidates = [...new Set([...robotsSitemaps, new URL("/sitemap.xml", homepage).toString()])];
  for (const candidate of sitemapCandidates) {
    if (!sameSite(candidate, domain)) continue;
    const discovered = await getSitemapUrls(candidate, domain);
    sitemapUrls.push(candidate, ...discovered.filter((url) => url.includes("sitemap")));
    for (const url of discovered) {
      if (sameSite(url, domain) && !pages.some((page) => page.url === url)) pages.push({ url, headings: [], kind: looksLikeArticle(url) ? "blog" : "page" });
    }
    if (discovered.length) break;
  }

  const navigationUrls = $("a[href]").map((_, element) => normalizeUrl($(element).attr("href") || "", homepageResponse.url)).get().filter((url): url is string => !!url && sameSite(url, domain));
  const candidates = [...new Set([...pages.map((page) => page.url), ...navigationUrls])].filter((url) => url !== homepageResponse.url);
  const articleCandidates = candidates.filter(looksLikeArticle);
  const selected = [...articleCandidates, ...candidates.filter((url) => !articleCandidates.includes(url))].slice(0, MAX_PAGES - 1);
  for (const url of selected) {
    if (!robotsAllows(robotsTxt, url)) continue;
    try {
      const response = await safeFetch(url, { maxBytes: 1_000_000 });
      if (response.status < 200 || response.status >= 400) continue;
      const page = extractPage(response.body, response.url, looksLikeArticle(url) ? "blog" : "page");
      const existing = pages.findIndex((item) => item.url === page.url || item.url === url);
      if (existing >= 0) pages[existing] = { ...pages[existing], ...page, kind: page.kind === "page" ? pages[existing].kind : page.kind };
      else pages.push(page);
    } catch (error) { errors.push(`${url}: ${error instanceof Error ? error.message : "crawl failed"}`); }
  }

  const discoveredBlogUrls = pages.filter((page) => page.kind === "blog" || looksLikeArticle(page.url)).map((page) => page.url);
  return {
    websiteUrl: homepage.toString(),
    domain,
    websiteTitle,
    discoveredBlogUrls: [...new Set(discoveredBlogUrls)].slice(0, 100),
    discoveredPages: pages.slice(0, 150),
    sitemapUrls: [...new Set(sitemapUrls)].slice(0, 100),
    robotsTxt,
    businessContext,
    analysisStatus: "completed" as const,
    lastAnalyzedAt: new Date(),
    crawlErrors: errors,
  };
}
