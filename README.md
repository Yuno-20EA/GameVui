# GameVui: IELTS QUEST

Data-driven IELTS RPG powered by **Phaser 4**, **React + Tailwind CSS DOM Overlay**, **Hono**, **Drizzle ORM (PostgreSQL)**, and **Redis**.

---

## Project Structure

```
d:/GameVui/
├── apps/
│   ├── api/                 # Hono backend, Drizzle ORM, Redis cache, LLM proxy
│   │   ├── drizzle/         # Generated PostgreSQL SQL migrations
│   │   └── src/
│   │       ├── adapters/    # External I/O adapters (CacheStore, LLM, Telemetry)
│   │       ├── db/          # Drizzle schema, pool client, and fixture seeder
│   │       ├── errors/      # Typed domain & infrastructure errors
│   │       └── repositories/# Postgres & In-Memory repository implementations
│   └── web/                 # (Pending Dev Approval) Vite + Phaser 4 + React/Tailwind
├── packages/
│   └── shared/              # Domain Core (Zod schemas, evidence anchor, HP formula, scoring)
├── corpus/                  # 400+ open-access IELTS quest vault & ingestion protocol
├── fixtures/                # Deterministic offline test payloads (LLM_MODE=fixture)
├── AGENTS.md                # Mandatory pre-code reading & verification protocol
├── rule.md                  # Immutable system invariants & mathematical contracts
├── code_quality_clean_architecture_rules.md
├── system_architecture_mermaid_diagrams.md
└── phase4.md                # QuestionInteraction plugins & gameplay mechanics
```

---

## Workspace Commands

| Command | Description |
| :--- | :--- |
| `npm run typecheck` | Run strict TypeScript checks across all workspaces |
| `npm test` | Run Vitest unit, property, and contract tests |
| `npm run lint` | Run ESLint strict type-checked rules (`zero any`) |
| `npm run db:generate` | Generate PostgreSQL migrations via `drizzle-kit` |
| `npm run db:migrate` | Apply migrations to PostgreSQL (`DATABASE_URL`) |
| `npm run db:seed` | Seed validated fixtures & corpus into `level_specs` |

