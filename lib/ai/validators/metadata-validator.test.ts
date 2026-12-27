import { describe, expect, it } from "vitest";
import { validateMetadata } from "./metadata-validator";

describe("metadata validation", () => {
  it("requires a readable slug and both metadata fields", () => {
    expect(validateMetadata({ slug: "AI-web-development", metaTitle: "Title", metaDescription: "Description" }).passed).toBe(false);
    expect(validateMetadata({ slug: "ai-web-development", metaTitle: "Title", metaDescription: "Description" }).passed).toBe(true);
  });
});
