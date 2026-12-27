# AI Workflow

## Stage-specific generation

Each stage has its own prompt module and structured response schema. OpenRouter requests are made only on the server with timeouts, bounded structured-response retries, and token/model logging.

1. **Website analysis** uses bounded crawler extraction. The optional website-analysis prompt can summarize only supplied content and URLs.
2. **Outline** returns 7–8 unique H2 headings. The user edits them and explicitly approves a hashed snapshot.
3. **Article** receives the title, exact keyword frequencies, approved outline, website context, instructions, and 1,150-word target. The service renders the draft and calculates actual metrics. It makes bounded revision attempts when metrics are outside requirements.
4. **CTA** is generated separately and inserted immediately after the introduction.
5. **Links** use only discovered internal candidates and verified Wikipedia candidates. Each suggestion requires approval before insertion.
6. **Metadata** generates an editable slug, title, and description.
7. **Humanization** and **proofreading** edit the actual saved HTML. Critical changes to approved headings, CTA position, or links are rejected and the original is restored.
8. **Final validation** combines deterministic structure, keyword, link, metadata, processing, and reachability checks. Failed checks produce a failed report and block completion.

## Counting policy

Visible article text is counted, including headings, lists, CTA, and anchor text. Metadata, slug, link URLs, SEO reports, and application instructions are excluded. Keyword matching is case-insensitive, Unicode-aware, whole-phrase, punctuation-tolerant, and non-overlapping. Actual counts are recalculated after generation, editing, link insertion, humanization, and proofreading.

## Reliability and cost

AI responses are never trusted for URLs, word counts, keyword counts, or approval. Invalid structured output is retried within bounds. GenerationLog records model and token usage. GenerationJob records support durable queued execution and idempotency. No detector-evasion or intentional-error behavior is included.
