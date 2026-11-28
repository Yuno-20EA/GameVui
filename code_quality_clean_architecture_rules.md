---
trigger: glob
globs: "**/*.ts, **/*.tsx"
description: "TypeScript monorepo clean architecture, strict typing, adapter pattern, error handling, and deterministic testing rules for IELTS Quest."
---

# CODE QUALITY & CLEAN ARCHITECTURE RULES (MONOREPO)

## 1. Monorepo Dependency Boundaries (Strict One-Way Flow)
Enforce Clean Architecture across workspaces. Never introduce circular dependencies:
- `packages/shared/` (**Domain Core**): Pure TypeScript functions, Zod schemas, config tables, and domain types. Allowed runtime dependency: `zod` only. NEVER import from `apps/web`, `apps/api`, browser DOM, or Node-only APIs (`fs`, `crypto` node-specific).
- `apps/api/` (**Backend & Adapters**): Depends on `@ielts-quest/shared`. Owns LLM calls, DB queries (Drizzle/Postgres), Redis rate limiting, and cost logging. NEVER import from `apps/web`.
- `apps/web/` (**Frontend & Engine**): Depends on `@ielts-quest/shared`. Owns Phaser 4 rendering and DOM overlays. NEVER import from `apps/api` or reference server secrets.
- `spikes/`: Throwaway Phase 0 benchmarks. NEVER import anything from `spikes/` into `apps/` or `packages/`.

## 2. Strict TypeScript Hygiene
- Compiler flags: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitReturns: true`.
- **Zero `any`:** Use `unknown` at all external boundaries (LLM responses, HTTP requests, `localStorage`, JSON parsing) and narrow immediately with Zod `.safeParse()`.
- **No silent suppressions:** Never use `@ts-ignore` or `@ts-expect-error` without an explicit comment explaining the upstream bug and removal condition.
- **Explicit contracts:** All exported functions and adapter methods MUST declare explicit parameter and return types.
- **Immutability by default:** Prefer `readonly` properties and `const` bindings; avoid mutating function arguments.

## 3. Adapter Pattern & Dependency Injection
All external I/O and volatile browser/cloud APIs MUST sit behind small TypeScript interfaces so tests run deterministically offline:
- `LlmClient`: `live` (Anthropic/Gemini API) vs. `fixture` (recorded JSON in `fixtures/`), toggled by `LLM_MODE`.
- `CacheStore`: PostgreSQL/Redis in production vs. in-memory `Map` in unit tests.
- `SttAdapter` & `SpeechOutAdapter`: Web Speech API by default, swappable for Whisper/Kokoro in Phase 6 without touching Scene logic.
- `UsageLogger`: Records `model`, `input_tokens`, `output_tokens`, `cost_usd`, `latency_ms`, `cache_hit`, and `ip_hash` on every live API request.

## 4. Domain Integrity & Error Handling
- **Deterministic Evidence Anchoring:** LLM outputs `{ ref, exactQuote }`; `validateSpec()` in `packages/shared` computes exact `{ start, end }` indices via deterministic substring/fuzzy matching. Reject or retry (max 1x) if evidence cannot be verified.
- **Hash Normalization:** Always pass raw user passages/transcripts through `normalizeSourceText()` (NFKC, unified `\n`, trimmed, collapsed whitespace) before generating SHA-256 `sourceHash`.
- **Explicit Error Handling:** Never write empty `catch {}` blocks. Map infrastructure failures (LLM timeout, invalid JSON, mic permission denied, rate limit hit) into typed application errors with clear user-facing fallback states.
- **Small, Focused Units:** Keep functions single-purpose (target < 40 lines) and files cohesive (target < 300 lines). Extract domain rules out of HTTP route handlers and Phaser Scenes into pure testable functions.

## 5. Testing & Pre-Commit Verification
- **Unit & Property Tests (`packages/shared`):** 100% coverage on `validateSpec`, `normalizeSourceText`, `scoreAnswer`, and `computeHpMax` (including property tests for $\text{hpMax} \ge 1$ and monotonicity in $N$).
- **Contract Tests (`apps/api`):** Test all endpoints against recorded `fixtures/` with `LLM_MODE=fixture` (0 API cost).
- **Security Gate:** Run bundle secret check before release to guarantee 0 API keys in `apps/web/dist`.
- **Mandatory Commands after edits:**
  1. `npm run typecheck`
  2. `npm test`
  3. `npm run lint` (Biome / ESLint)