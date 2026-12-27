import { safeFetch } from "@/lib/crawling/safe-request";

export type WikipediaCandidate = { url: string; title: string; description?: string };

export async function findWikipediaCandidates(search: string): Promise<WikipediaCandidate[]> {
  const api = new URL("https://en.wikipedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("list", "search");
  api.searchParams.set("srsearch", search.slice(0, 200));
  api.searchParams.set("srlimit", "5");
  api.searchParams.set("format", "json");
  const response = await safeFetch(api.toString(), { maxBytes: 500_000, timeoutMs: 15_000 });
  if (response.status !== 200) throw new Error("Wikipedia search is unavailable");
  const data = JSON.parse(response.body) as { query?: { search?: Array<{ title: string; snippet?: string }> } };
  return (data.query?.search || []).map((item) => ({
    title: item.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
    description: item.snippet?.replace(/<[^>]+>/g, "").trim(),
  }));
}
