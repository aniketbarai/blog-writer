export function generateSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
    .filter((word) => !["a", "an", "the", "and", "or", "of", "for", "to"].includes(word))
    .slice(0, 8)
    .join("-")
    .slice(0, 100)
    .replace(/-+$/g, "");
}
