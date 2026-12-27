export function robotsAllows(robotsTxt: string | undefined, targetUrl: string, userAgent = "BlogWriter"): boolean {
  if (!robotsTxt) return true;
  const path = `${new URL(targetUrl).pathname}${new URL(targetUrl).search}`;
  const lines = robotsTxt.split(/\r?\n/).map((line) => line.replace(/#.*$/, "").trim()).filter(Boolean);
  let active = false;
  const rules: Array<{ type: "allow" | "disallow"; path: string }> = [];
  for (const line of lines) {
    const match = line.match(/^([^:]+):\s*(.*)$/);
    if (!match) continue;
    const [, rawKey, rawValue] = match;
    const key = rawKey.trim().toLowerCase();
    const value = rawValue.trim();
    if (key === "user-agent") {
      if (active && rules.length) break;
      active = value === "*" || value.toLowerCase().includes(userAgent.toLowerCase());
      continue;
    }
    if (!active || (key !== "allow" && key !== "disallow")) continue;
    rules.push({ type: key, path: value });
  }
  if (!rules.length) return true;
  const matches = rules.filter((rule) => rule.path && path.startsWith(rule.path)).sort((a, b) => b.path.length - a.path.length);
  if (!matches.length) return true;
  return matches[0].type === "allow";
}
