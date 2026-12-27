import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import type { IncomingMessage, RequestOptions } from "node:http";

export type SafeResponse = { status: number; headers: IncomingMessage["headers"]; body: string; url: string };

export function isPrivateIp(address: string): boolean {
  try {
    let parsed = ipaddr.parse(address.split("%")[0]);
    if (parsed.kind() === "ipv6") {
      const ipv6 = parsed as ipaddr.IPv6;
      if (ipv6.isIPv4MappedAddress()) parsed = ipv6.toIPv4Address();
    }
    // Only globally routable unicast addresses are eligible for crawling/linking.
    return parsed.range() !== "unicast";
  } catch {
    return true;
  }
}

export async function resolvePublicAddresses(hostname: string): Promise<Array<{ address: string; family: number }>> {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("Private or local hostnames are not allowed");
  let addresses: Array<{ address: string; family: number }>;
  try { addresses = await lookup(hostname, { all: true, verbatim: true }); }
  catch { throw new Error("The website hostname could not be resolved"); }
  if (!addresses.length || addresses.some((entry) => isPrivateIp(entry.address))) throw new Error("The website resolves to a private or restricted IP address");
  return addresses;
}

export function assertPublicUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only HTTP and HTTPS URLs are allowed");
  if (url.username || url.password) throw new Error("URLs containing credentials are not allowed");
  return url;
}

async function requestOnce(url: URL, timeoutMs: number, maxBytes: number): Promise<SafeResponse> {
  const addresses = await resolvePublicAddresses(url.hostname);
  return new Promise<SafeResponse>((resolve, reject) => {
    const options: RequestOptions = {
      method: "GET",
      timeout: timeoutMs,
      headers: { "User-Agent": "BlogWriterCrawler/1.0 (+approval-based SEO research)", Accept: "text/html,application/xhtml+xml,application/xml,text/plain,*/*;q=0.8", "Accept-Encoding": "identity" },
      // Pin the already-validated addresses so a second DNS lookup cannot rebind the request.
      lookup: (_hostname, lookupOptions, callback) => {
        if (lookupOptions.all) callback(null, addresses.map((entry) => ({ address: entry.address, family: entry.family })));
        else callback(null, addresses[0].address, addresses[0].family);
      },
    };
    const onResponse = (response: IncomingMessage) => {
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxBytes) { response.destroy(); reject(new Error("Response exceeded the crawl size limit")); return; }
        chunks.push(chunk);
      });
      response.on("end", () => resolve({ status: response.statusCode || 0, headers: response.headers, body: Buffer.concat(chunks).toString("utf8"), url: url.toString() }));
      response.on("error", reject);
    };
    const req = url.protocol === "https:" ? httpsRequest(url, options, onResponse) : httpRequest(url, options, onResponse);
    req.on("timeout", () => req.destroy(new Error("Website request timed out")));
    req.on("error", reject);
    req.end();
  });
}

export async function safeFetch(input: string, options: { timeoutMs?: number; maxBytes?: number; maxRedirects?: number } = {}): Promise<SafeResponse> {
  const timeoutMs = options.timeoutMs || 12_000;
  const maxBytes = options.maxBytes || 1_500_000;
  let current = assertPublicUrl(input);
  const maxRedirects = options.maxRedirects ?? 5;
  for (let redirect = 0; redirect <= maxRedirects; redirect += 1) {
    const response = await requestOnce(current, timeoutMs, maxBytes);
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.location;
      if (!location) return response;
      if (redirect === maxRedirects) throw new Error("Too many website redirects");
      current = assertPublicUrl(new URL(location, current).toString());
      continue;
    }
    return response;
  }
  throw new Error("Website redirect limit exceeded");
}
