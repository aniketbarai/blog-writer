export function htmlToTextClient(html: string): string {
  if (typeof window === "undefined") return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const document = new DOMParser().parseFromString(html, "text/html");
  document.querySelectorAll("script, style, noscript, [data-seo-metadata]").forEach((element) => element.remove());
  return (document.body.textContent || "").replace(/\s+/g, " ").trim();
}
