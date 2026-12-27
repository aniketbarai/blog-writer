import { describe, expect, it } from "vitest";
import { initialStageStatuses } from "./workflow";
import { resetBlogPipeline, type BlogWorkflowState } from "./workflow-state";

function blogFixture(): BlogWorkflowState {
  const statuses = initialStageStatuses();
  Object.keys(statuses).forEach((key) => { statuses[key as keyof typeof statuses] = "completed"; });
  return {
    stageStatuses: statuses,
    workflowStage: "validation",
    status: "completed",
    humanizationStatus: "completed",
    proofreadingStatus: "completed",
    validationReport: { status: "passed" },
    generatedOutline: ["Section"],
    approvedOutline: { headings: ["Section"], approvedAt: new Date() },
    articleHtml: '<h1>Title</h1><p>Introduction</p><p data-cta="true">Buy now</p><h2>Section</h2><p><a href="https://site.test/blog/one">One</a></p>',
    articleContent: { version: 1, blocks: [] },
    wordCount: 1150,
    cta: { text: "Buy now", position: "after-introduction" },
    internalLinks: [{ id: "internal" }],
    externalLinks: [{ id: "wiki" }],
    slug: "title",
    metaTitle: "Title",
    metaDescription: "Description",
  };
}

describe("blog workflow invalidation", () => {
  it("removes CTA and link artifacts when article edits require them to be redone", () => {
    const blog = blogFixture();
    resetBlogPipeline(blog, "cta");
    expect(blog.articleHtml).not.toContain("data-cta");
    expect(blog.articleHtml).not.toContain("<a ");
    expect(blog.articleHtml).toContain("Introduction");
    expect(blog.cta).toBeUndefined();
    expect(blog.internalLinks).toEqual([]);
    expect(blog.externalLinks).toEqual([]);
    expect(blog.slug).toBeUndefined();
    expect(blog.humanizationStatus).toBe("not-started");
    expect(blog.stageStatuses.validation).toBe("not-started");
  });

  it("preserves approved content when only metadata and processing need to be rerun", () => {
    const blog = blogFixture();
    resetBlogPipeline(blog, "metadata");
    expect(blog.articleHtml).toContain("data-cta");
    expect(blog.articleHtml).toContain("<a ");
    expect(blog.cta).toBeDefined();
    expect(blog.internalLinks).toHaveLength(1);
    expect(blog.slug).toBeUndefined();
    expect(blog.proofreadingStatus).toBe("not-started");
  });

  it("clears the approved outline and all generated content on outline regeneration", () => {
    const blog = blogFixture();
    resetBlogPipeline(blog, "outline");
    expect(blog.approvedOutline).toBeUndefined();
    expect(blog.generatedOutline).toEqual([]);
    expect(blog.articleHtml).toBeUndefined();
    expect(blog.wordCount).toBe(0);
  });
});
