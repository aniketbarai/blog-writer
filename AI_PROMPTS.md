# AI Prompts

Prompt builders are in `lib/ai/prompts`:

- `website-analysis.ts` — supplied-content business summary only.
- `outline-generation.ts` — exactly 7–8 distinct H2 headings.
- `article-generation.ts` — structured introduction, approved sections, H3s/lists, and conclusion.
- `cta-generation.ts` — one natural post-introduction CTA.
- `link-suggestion.ts` — exactly two supplied internal candidates and one supplied Wikipedia candidate.
- `metadata-generation.ts` — slug, meta title, and meta description.
- `humanization.ts` — edit the supplied article while preserving structure, links, CTA, meaning, and keywords.
- `proofreading.ts` — grammar and clarity corrections with the same preservation constraints.

## Structured output

The client requests JSON objects and validates them with Zod before services persist results. Markdown code fences are removed only at the outer response boundary. Invalid JSON/schema responses receive bounded retries. API rate-limit and authentication errors are surfaced rather than hidden.

## Model configuration

`OPENROUTER_MODEL` sets the default. `OPENROUTER_MODEL_OUTLINE`, `OPENROUTER_MODEL_ARTICLE`, `OPENROUTER_MODEL_CTA`, `OPENROUTER_MODEL_LINKS`, `OPENROUTER_MODEL_METADATA`, `OPENROUTER_MODEL_HUMANIZATION`, and `OPENROUTER_MODEL_PROOFREADING` override individual stages. Keys remain in server environment variables.

## Safety rules

Prompts prohibit invented URLs, keyword stuffing, unsupported business claims, intentional grammatical errors, and AI-detector bypass claims. Programmatic validators remain authoritative even when a model follows instructions.
