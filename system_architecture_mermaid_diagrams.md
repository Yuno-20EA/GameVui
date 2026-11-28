# IELTS Quest — Kiến Trúc Hệ Thống & Sơ Đồ (Mermaid)

> **Quy tắc bảo trì tài liệu:** Mỗi khi thêm Scene mới, API endpoint mới, dạng câu hỏi mới trong `LevelSpec`, hoặc thay đổi bảng Database, cần cập nhật sơ đồ tương ứng trong tệp này để giữ Single Source of Truth cho cả người phát triển và Agent.

---

## 1. Tổng quan Kiến trúc Monorepo & Luồng Phụ Thuộc

```mermaid
flowchart TB
    subgraph Client["apps/web (Vite + TypeScript)"]
        DOM["DOM Overlay (React/Preact + Tailwind)\nĐọc văn bản, Writing Editor, Evidence Review"]
        BUS["Typed EventBus + InputFocusManager"]
        PHASER["Phaser 4 Engine\nScenes, Entities, Systems, QuestionInteractions"]
        AUDIO["Adapters: SttAdapter & SpeechOutAdapter\n(Web Speech API / Future Whisper)"]

        DOM <--> BUS
        BUS <--> PHASER
        PHASER <--> AUDIO
    end

    subgraph Shared["packages/shared (Domain Core - Pure TS)"]
        ZOD["Zod Schemas (LevelSpec, GradeResult)"]
        VAL["validateSpec & Evidence Matcher"]
        LOGIC["normalizeSourceText, computeHpMax, scoreAnswer"]
    end

    subgraph Server["apps/api (Hono Backend)"]
        API["REST & SSE Endpoints\n/levels/*, /grade/writing, /speaking/turn"]
        RL["Rate Limiter & Daily Budget Cap"]
        ORCH["Level Generator & Retry (max 1x)"]
        LOG["Usage & Cost Logger (S2, S6, S8)"]
    end

    subgraph Infra["Hạ tầng & Dịch vụ ngoài"]
        LLM["LLM Providers\n(Sonnet: Spec/Writing · Haiku: Speaking)"]
        PG[("PostgreSQL (Neon/Supabase)\nlevel_specs JSONB, llm_usage_logs")]
        REDIS[("Upstash Redis\nRate Limit, Dedup Lock")]
    end

    Client -->|HTTPS JSON / SSE| API
    Client -.->|import types & pure fns| Shared
    Server -.->|import schemas & validators| Shared

    API --> RL
    RL <--> REDIS
    API --> ORCH
    ORCH <--> PG
    ORCH <--> LLM
    ORCH --> LOG
    LOG --> PG
```

---

## 2. Luồng Tạo Màn Chơi & Kiểm Chứng Bằng Chứng (Reading / Listening)

Sơ đồ này thể hiện bất biến cốt lõi **D1 & D8**: LLM chỉ trả về trích dẫn nguyên văn (`exactQuote`), mã tất định trong `packages/shared` tự tính chỉ số `start/end` và cache kết quả theo `sourceHash` đã chuẩn hóa.

```mermaid
sequenceDiagram
    actor User as Người học
    participant Web as apps/web (DOM + Phaser 4)
    participant API as apps/api (Hono)
    participant Shared as packages/shared
    participant Cache as PostgreSQL (level_specs)
    participant LLM as LLM (Sonnet)

    User->>Web: Dán bài đọc/transcript + câu hỏi
    Web->>API: POST /api/levels/reading (progress bar)
    API->>Shared: normalizeSourceText(input) -> SHA-256 sourceHash
    API->>Cache: Tìm (source_hash, schema_version)

    alt Cache Hit
        Cache-->>API: Trả về LevelSpec (JSONB)
        API-->>Web: 200 OK (cacheHit: true)
    else Cache Miss
        API->>LLM: Gọi prompt sinh LevelSpec (trả về ref + exactQuote)
        LLM-->>API: Raw JSON
        API->>Shared: validateSpec() + khớp exactQuote -> tính start/end

        alt Hợp lệ
            API->>Cache: Lưu LevelSpec JSONB + log chi phí
            API-->>Web: 200 OK (LevelSpec hợp lệ)
        else Lỗi Schema hoặc sai Evidence
            API->>LLM: Thử lại tối đa 1 lần kèm thông báo lỗi cụ thể
            LLM-->>API: Raw JSON (lần 2)
            API->>Shared: validateSpec() lần 2
            alt Hợp lệ lần 2
                API->>Cache: Lưu LevelSpec JSONB + log chi phí
                API-->>Web: 200 OK
            else Vẫn lỗi
                API-->>Web: 422 Unprocessable (thông báo rõ, không treo game)
            end
        end
    end

    Web->>Web: Phaser 4 render Scene + gắn Evidence Map vào DOM Overlay
```

---

## 3. Luồng Speaking Độ Trễ Thấp (Mục tiêu S6: $p_{50} < 3\text{s}$)

```mermaid
sequenceDiagram
    actor User as Người học
    participant Scene as SpeakingScene (Phaser + DOM)
    participant STT as SttAdapter (Web Speech / Fallback Input)
    participant API as /api/speaking/turn (Hono SSE)
    participant LLM as LLM Nhanh (Haiku)
    participant TTS as SpeechOutAdapter

    User->>Scene: Nhấn giữ nút nói (Push-to-Talk)
    Scene->>STT: Bắt đầu nhận diện giọng nói (không lưu audio)
    User->>Scene: Thả nút (t0 = stop speaking)
    STT-->>Scene: Transcript câu trả lời + chỉ số WPM/filler
    Scene->>API: POST transcript + trạng thái FSM (Part 1/2/3)
    API->>LLM: Stream phản hồi Examiner ngắn gọn
    loop SSE Streaming theo từng câu
        LLM-->>API: Token stream
        API-->>Scene: Gửi ngay câu hoàn chỉnh đầu tiên (t1)
        Scene->>TTS: Phát giọng NPC ngay khi nhận câu đầu (t1 - t0 < 3s)
    end
```

---

## 4. Sơ Đồ Cơ Sở Dữ Liệu Mở Rộng Theo 3 Giai Đoạn (ERD)

Thiết kế cho phép triển khai **Giai đoạn 1 (MVP không tài khoản)** ngay lập tức, sau đó mở rộng mượt sang **Giai đoạn 2 (Tài khoản & Tiến trình)** và **Giai đoạn 3 (Sổ từ vựng SRS)** mà không cần đập đi xây lại bảng cũ.

```mermaid
erDiagram
    %% GIAI ĐOẠN 1: MVP DEPLOY WEB (CACHE + TELEMETRY + GUEST)
    level_specs {
        uuid id PK
        varchar source_hash UK "SHA-256 normalized text"
        int schema_version
        varchar skill "reading|listening|writing|speaking"
        jsonb spec_json "Validated LevelSpec"
        boolean is_public_sample "Chống cold-start"
        int hit_count
        timestamptz created_at
    }

    llm_usage_logs {
        uuid id PK
        varchar request_id
        varchar endpoint
        varchar model
        int input_tokens
        int output_tokens
        numeric cost_usd
        int latency_ms
        boolean cache_hit
        varchar ip_hash
        timestamptz created_at
    }

    anonymous_sessions {
        uuid guest_id PK "Lưu ở cookie/localStorage từ v1"
        uuid migrated_user_id FK "Nullable cho tới GĐ 2"
        timestamptz created_at
    }

    %% GIAI ĐOẠN 2: TÀI KHOẢN & ĐỒNG BỘ TIẾN TRÌNH
    users {
        uuid id PK
        varchar email UK
        varchar auth_provider
        numeric target_band
        int xp_total
        int streak_days
        timestamptz created_at
    }

    level_attempts {
        uuid id PK
        uuid user_id FK
        uuid level_spec_id FK
        varchar mode "practice|exam"
        int score
        int max_score
        int hp_remaining
        numeric estimated_band
        int duration_sec
        timestamptz completed_at
    }

    attempt_answers {
        uuid id PK
        uuid attempt_id FK
        varchar question_id
        jsonb user_answer
        boolean is_correct
        jsonb ai_feedback
    }

    %% GIAI ĐOẠN 3: SCALE & PHASE 6 (SPACED REPETITION)
    vocab_cards {
        uuid id PK
        uuid user_id FK
        uuid source_level_id FK
        varchar word
        text context_sentence
        float ease_factor
        int interval_days
        timestamptz next_review_at
    }

    users ||--o{ anonymous_sessions : "gộp tiến trình v1"
    users ||--o{ level_attempts : "thực hiện"
    level_specs ||--o{ level_attempts : "được chơi trong"
    level_attempts ||--o{ attempt_answers : "gồm các câu trả lời"
    users ||--o{ vocab_cards : "ôn tập SRS"
    level_specs ||--o{ vocab_cards : "trích xuất từ"
```

---

## 5. Phân Cấp Màn Chơi Theo Band (4.5 đến 8.0+) & Tự Tạo Màn Chơi (Level Forge)

```mermaid
flowchart TD
    subgraph Progression["Hệ Thống Phân Tầng Tháp Thử Thách (Band Towers)"]
        B45["Band 4.5 - 5.0: Pháo Đài Tân Binh (Novice Citadel)\n- Từ vựng cơ bản, bằng chứng trực diện\n- hpMax hào phóng (alpha = 0.50), ít bẫy nhiễu"]
        B55["Band 5.5 - 6.0: Rừng Khởi Nguyên (Apprentice Groves)\n- Paraphrase cơ bản, bẫy từ đồng nghĩa\n- hpMax vừa phải (alpha = 0.65)"]
        B65["Band 6.5 - 7.0: Đền Thờ Trí Tuệ (Adept Sanctuary)\n- Cấu trúc phức hợp, suy luận gián tiếp\n- hpMax siết chặt (alpha = 0.75)"]
        B75["Band 7.5 - 8.0+: Đỉnh Cổ Long (Grandmaster Spire)\n- Thuật ngữ học thuật, bẫy Not Given cực tinh vi\n- hpMax tối thiểu (alpha = 0.88), tốc độ cao"]
        
        B45 --> B55 --> B65 --> B75
    end

    subgraph LevelForge["Tính Năng Tự Tạo Màn Chơi (Custom Quest Forge)"]
        Input["Người chơi dán bài đọc / bài tập tùy ý"]
        TargetBand["Chọn Target Band mục tiêu (4.5 -> 8.0+)"]
        Norm["normalizeSourceText() -> SHA-256 sourceHash"]
        CheckDB{"Đã có trong Cache?"}
        
        Input --> TargetBand --> Norm --> CheckDB
        CheckDB -- Có --> InstantPlay["Mở ngay Màn chơi từ Cache (0s chờ)"]
        CheckDB -- Chưa --> LLMPipeline["LLM trích xuất câu hỏi theo Band đã chọn\n+ Anchor exactQuote qua packages/shared"]
        LLMPipeline --> SaveSpec["Lưu vào level_specs (is_public_sample: false)"]
        SaveSpec --> InstantPlay
    end

    LevelForge -.->|Đưa vào tương ứng độ khó| Progression
```

---

## 6. Sơ Đồ Tuyến Nhân Vật & Đối Kháng (Character Roster & Combat Dynamics)

```mermaid
flowchart LR
    subgraph Heroes["Phe Người Chơi (Scholar Adventurers)"]
        Lexi["Lexi - Ngữ Pháp Sĩ (The Scribe)\nKỹ năng: Thấu thị cấu trúc câu & từ đồng nghĩa"]
        Veritus["Veritus - Kẻ Tìm Chân Lý (The Inquisitor)\nKỹ năng: Nhát kiếm Chân Lý (Đặc trị TFNG)"]
        Echo["Echo - Người Ghi Âm (The Chronicler)\nKỹ năng: Khiên Sóng Âm (Đặc trị Listening)"]
    end

    subgraph Companions["Bạn Đồng Hành & Cố Vấn"]
        Pips["Pips - Tinh Linh Từ Vựng (Lexical Sprite)\nGợi ý ngữ nghĩa & phát hiện bẫy paraphrase"]
        Alistair["Đại Trưởng Lão Alistair (The Grand Examiner)\nĐánh giá năng lực & trao chứng chỉ Band"]
    end

    subgraph Guardians["Phe Đối Kháng: Thủ Lĩnh Bài Thi (Test Guardians)"]
        Imp["Yêu Tinh Đánh Lạc Hướng (Distractor Imp)\nChiêu thức: Thả từ khóa giả trong bài"]
        Golem["Thạch Nhân Tiêu Đề (Heading Golem)\nChiêu thức: Giấu ý chính sâu trong đoạn"]
        Phantom["Bóng Ma Not Given (Void of Not Given)\nChiêu thức: Khiến người chơi suy diễn quá đà"]
        Titan["Cự Long Cú Pháp 8.0+ (Titan of Syntax)\nThủ lĩnh tối cao: Bài thi tổng hợp toàn năng"]
    end

    Heroes <-->|Đối đầu qua từng câu hỏi| Guardians
    Companions -.->|Hỗ trợ & Hướng dẫn| Heroes
```

---

## 7. Sơ Đồ Đấu Trường Kỹ Năng & Đường Ống Dữ Liệu Hoàn Chỉnh (Updated Arenas & Corpus Pipeline)

```mermaid
flowchart TB
    subgraph Client["apps/web (Phaser 4 + React 19 DOM Overlay)"]
        direction TB
        ArenaScene["Phaser 4 Canvas (z-0)\nBootScene, ArenaScene, CharacterRig"]
        IFM["InputFocusManager (.dom-overlay-interactive -> Mutes Phaser Keys)"]
        Store["useGameStore (Zustand + guestId)"]

        subgraph Arenas["DOM Overlay Skill Arenas (pointer-events-auto)"]
            ReadingUI["Reading Arena\nPassageCodex + 7 Question Interactions"]
            ListeningUI["Listening Arena\nListeningAudioPlayer (Scrubber + Speed + Cue Sync) + Codex + Questions"]
            WritingUI["Writing Task 2 Arena\nLive Word Counter (250+) + 40m Timer + 4-Criteria Rubric"]
            SpeakingUI["Speaking Oral Chamber\nPush-to-Talk STT + Part 1/2/3 + SSE Examiner Stream + TTS"]
        end

        OverlayRoot["OverlayRoot (fixed inset-0 pointer-events-none z-20)"]
        OverlayRoot --> Arenas
        Arenas -.->|focus / blur| IFM
        IFM -.->|disable / enable keys| ArenaScene
        Arenas -->|actions| Store
        Store -->|combat events| ArenaScene
    end

    subgraph Shared["packages/shared (Pure TS Domain Core)"]
        Contracts["LevelSpec, API DTOs, WritingGradeResult, SpeakingGradeResult"]
        Validators["validateSpec(), normalizeSourceText(), computeHpMax(), scoreAnswer()"]
    end

    subgraph Backend["apps/api (Hono REST & SSE Server)"]
        Endpoints["/api/health, /api/levels/*, /api/grade/writing, /api/speaking/turn (SSE)"]
        Services["LevelGeneratorService (Dedup + 1x Retry), WritingGraderService, SpeakingTurnService"]
        Adapters["TwoTierCacheStore (Memory/Redis + Postgres) & LlmClient (Fixture / Gemini / Anthropic)"]
        Endpoints --> Services --> Adapters
    end

    subgraph Data["Persistence, Corpus & Verification"]
        PG[("PostgreSQL 16 (Drizzle ORM)")]
        Corpus["corpus/ Pipeline (scripts/ingest-corpus.ts + sources_queue.json -> registry.json)"]
        E2E["Playwright E2E (apps/web/e2e/gameplay.spec.ts) & Vitest"]
    end

    Client -->|HTTP JSON / SSE| Endpoints
    Client -.-> Shared
    Backend -.-> Shared
    Adapters --> PG
    Corpus -.->|db:seed via seedRunner.ts| PG
    E2E -.->|Drives headless browser| Client
```
