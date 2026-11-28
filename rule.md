# IELTS QUEST — SYSTEM INVARIANTS & AGENT RULES

## 1. Core Architecture (Immutable)
- **Paradigm:** Data-driven game engine. LLM generates ONLY validated JSON (`LevelSpec`); deterministic frontend engine renders it. NEVER let LLM generate executable game code.
- **Monorepo (npm workspaces):**
  - `apps/web/`: Vite + TypeScript + Phaser 4 (pinned exact version) + React/Preact DOM Overlay (Tailwind).
  - `apps/api/`: Hono (TypeScript) — LLM proxy, Zod validation, cache, rate limit, cost logging.
  - `packages/shared/`: Single Source of Truth for Zod schemas, `validateSpec`, `normalizeSourceText`, `computeHpMax`, `scoreAnswer`.
  - `fixtures/`: Recorded LLM responses & sample `LevelSpec` JSONs for deterministic offline tests.
  - `spikes/`: Throwaway Phase 0 benchmarks (never import into `apps/` or `packages/`).

## 2. Hard Constraints (ALWAYS / NEVER)
- **ALWAYS:**
  1. Validate every LLM response via Zod + deterministic evidence verification in `packages/shared` before returning to client.
  2. Anchor every question to `evidence`. LLM outputs `{ ref, exactQuote }`; deterministic code computes `{ start, end }` via exact/fuzzy substring match. NEVER trust LLM character offsets.
  3. Normalize input text (NFKC, collapse whitespace, trim, unify `\n`) before computing SHA-256 `sourceHash` for caching.
  4. Label AI-generated Writing/Speaking scores explicitly as estimates with $\pm$ band uncertainty; Speaking Pronunciation MUST state `"not_evaluated"` in v1.
  5. Implement `InputFocusManager`: automatically disable Phaser keyboard capture (`WASD`/hotkeys) whenever any DOM overlay or `<input>`/`<textarea>` has focus.
  6. Use `LLM_MODE=fixture` as default during development, unit tests, and Playwright E2E tests.
  7. Run `npm run typecheck && npm test` after every code modification.
- **NEVER:**
  1. Expose any API key in `apps/web/` (verified via grep on production bundle).
  2. Store raw user audio files on server or DB (privacy invariant).
  3. Bundle copyrighted Cambridge/IDP/British Council exams in repo.
  4. Build v1 out-of-scope features: user accounts/auth, payments, leaderboards, multiplayer, native mobile apps, OCR/PDF parsing, Writing Task 1, on-device Whisper/TTS.

## 3. Mathematical & Data Contracts
- **HP Formula (Listening / Exam Mode):**
  $$\text{hpMax}(N, b) = \max\left(1, \lceil N \cdot (1 - \alpha(b)) \rceil\right)$$
  where $N \in \mathbb{Z}^+$ is total questions, $\alpha(b)$ is target band accuracy threshold stored in `packages/shared/src/config/bandAccuracy.ts`. Must satisfy monotonicity: $N_1 \le N_2 \implies \text{hpMax}(N_1, b) \le \text{hpMax}(N_2, b)$.
- **LevelSpec Contract (`packages/shared/src/schemas/levelSpec.ts`):**
  - `schemaVersion: number` (mandatory for forward-compatible JSONB caching).
  - `skill: 'reading' | 'listening' | 'writing' | 'speaking'`.
  - `questions[].type`: `'tfng' | 'mcq' | 'gap_fill' | 'match_heading' | 'match_info' | 'map_label' | 'short_answer'`.
  - Adding a new question type = add 1 component implementing `QuestionInteraction` interface. Do NOT alter core engine loop.
- **Database Scale-Ready Invariants (PostgreSQL + Drizzle ORM + Redis):**
  - Primary keys: `UUIDv7` (or `UUIDv4`).
  - Cache table `level_specs`: unique index on `(source_hash, schema_version)`, payload stored as `JSONB`.
  - Telemetry table `llm_usage_logs`: log `model`, `input_tokens`, `output_tokens`, `cost_usd`, `latency_ms`, `cache_hit`, `ip_hash` on every API call.
  - Issue anonymous `guest_id` (UUID in localStorage/cookie) from v1 for seamless migration to `users` table in v2.

## 4. Coding & Verification Standards
- Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, zero `any`).
- Pure functions for all domain logic in `packages/shared/` (100% unit test coverage).
- Adapter pattern mandatory for external I/O: `LlmClient`, `SttAdapter`, `SpeechOutAdapter`, `CacheStore`.
- Before finishing any task, output: (1) Files modified, (2) Exact verification command run & result, (3) Any unresolved edge cases.