# BẢNG THEO DÕI TIẾN ĐỘ DỰ ÁN IELTS QUEST

> **Ngày cập nhật:** 27/11/2026  
> **Phiên bản hiện tại:** v0.1.0-alpha (Pre-Test Readiness Complete)  
> **Kiểm chứng chất lượng:** TypeScript Strict (100%), ESLint Strict (`0 errors`), Vitest (`29/29 passed`), Vite Build + Bundle Audit (`0 secrets`)  

---

## 1. TỔNG QUAN TÌNH TRẠNG DỰ ÁN

| Phân hệ / Workspace | Mục tiêu kiến trúc | Trạng thái | Đánh giá hoàn thành |
| :--- | :--- | :---: | :---: |
| **Domain Core (`packages/shared`)** | Single Source of Truth cho Schemas, HP Formula, Evidence Matcher | **HOÀN TẤT (100%)** | 9/9 unit tests pass; Zod LevelSpec, SHA-256, computeHpMax |
| **Backend API (`apps/api`)** | Hono API, Dual Repos (Memory/PG), RateLimiter, LLM Client, SSE | **HOÀN TẤT (100%)** | 10/10 tests pass; auto-load `.env`, PG/Redis fallback, seed đủ 4 kỹ năng |
| **Game Engine & UI (`apps/web`)** | Phaser 4 (Canvas z-0) + Tailwind DOM Overlay (z-20) + 4 Arenas | **HOÀN TẤT (100% MVP v1)** | 10/10 unit tests + Playwright E2E suite; API catalog wired, WASD container rig, `ATTRIBUTION.md` |
| **Kho Dữ Liệu Bài Tập (`corpus/`)** | 400+ bài tập Open Access (100 bài / kỹ năng) across 4 Band Tiers | **ĐANG TRIỂN KHAI (16/400)** | 16 bài mẫu hạt giống đã nạp, validate & seed tự động; chờ đợt mở rộng 400+ bài |
| **Cơ Sở Dữ Liệu & Hạ Tầng** | Drizzle ORM, PostgreSQL (Neon/Supabase), Upstash Redis, Docker | **HOÀN TẤT (100%)** | Schemas (`level_specs`, `anonymous_sessions`, `llm_usage_logs`), migrations, seed scripts sẵn sàng |
| **Giai đoạn 2 (Tài khoản & SRS)** | Auth (Google/Email), User Progress Sync, Spaced Repetition (SM-2) | **CHƯA BẮT ĐẦU (0%)** | Theo thiết kế ERD Giai đoạn 2 & 3 (Sau khi ra mắt MVP v1) |

---

## 2. BẢNG CHECKLIST CHI TIẾT THEO TỪNG HẠNG MỤC

### 2.1. Domain Core (`packages/shared/`) — [100% HOÀN TẤT]
- [x] **Zod Schemas:** Định nghĩa hợp đồng dữ liệu chuẩn `LevelSpecSchema`, `Skill`, `QuestionType` (`tfng`, `mcq`, `gap_fill`, `match_heading`, `match_info`, `map_label`, `short_answer`).
- [x] **API Contracts:** DTOs cho `GenerateLevelRequest/Response`, `WritingGradeRequest/Result`, `SpeakingTurnRequest/Response`.
- [x] **Evidence Anchoring Invariant:** Thuật toán so khớp `exactQuote` tất định để tính `{ start, end }`, không tin cậy offset từ LLM.
- [x] **Text Normalization:** `normalizeSourceText` (NFKC, collapse whitespace, trim, unify newlines).
- [x] **Deterministic Hashing:** `computeSourceHash` (SHA-256) phục vụ cache màn chơi không trùng lặp.
- [x] **Mathematical Formula:** `computeHpMax(N, b)` đảm bảo tính đơn điệu, $N \ge 1$ theo bảng ngưỡng `bandAccuracy`.
- [x] **Deterministic Scoring:** `scoreAnswer` tính điểm từng loại câu hỏi.

---

### 2.2. Backend Services & Adapters (`apps/api/`) — [100% HOÀN TẤT]
- [x] **Hono REST & SSE Server:** Thiết lập pipeline middleware gọn nhẹ, typed error handler.
- [x] **Monorepo `.env` Loader & Local Fallback:** Tự nạp `.env` gốc (`loadRootEnvIfPresent`), tự động fallback an toàn sang In-Memory + auto-seed nếu Postgres/Redis chưa bật ở môi trường dev.
- [x] **Guest Session Middleware:** Tự động tạo và bảo lưu `guest_id` (UUIDv7/UUIDv4) ở header/cookie.
- [x] **Dual-Tier Cache:** `CacheStore` hỗ trợ Memory LRU và Upstash Redis.
- [x] **Dual-Mode LLM Client:**
  - `FixtureLlmClient`: Phục vụ phát triển offline, unit test và CI (`LLM_MODE=fixture`).
  - `LiveLlmClient`: Kết nối Claude hoặc Google Gemini.
- [x] **Level Generator Service:** Tự động chuẩn hóa, kiểm tra cache, deduplication lock, retry tối đa 1 lần nếu LLM sai format.
- [x] **Writing Grader Service:** Đánh giá Writing Task 2 theo 4 tiêu chí chuẩn IELTS (TR, CC, LR, GRA).
- [x] **Speaking Turn Service:** SSE streaming theo thời gian thực ($p_{50} < 3\text{s}$), tuân thủ quy tắc `pronunciation: "not_evaluated"` trong v1.
- [x] **Telemetry & Cost Tracking:** Ghi log chi tiết `input_tokens`, `output_tokens`, `cost_usd`, `latency_ms` vào `llm_usage_logs`.
- [x] **Drizzle ORM & Database Schema:** Bảng `level_specs` (JSONB + index hash), `anonymous_sessions`, `llm_usage_logs`.
- [x] **Corpus Seeding:** Tự động seed đủ 5 nguồn (`fixtures/passages`, `corpus/reading`, `corpus/listening`, `corpus/writing`, `corpus/speaking`).

---

### 2.3. Frontend & Game Engine (`apps/web/`) — [100% MVP v1 HOÀN TẤT]
- [x] **Phaser 4 Engine (Canvas z-0):**
  - `BootScene`: Khởi tạo engine, tải texture, cấu hình `pixelArt: true` + `roundPixels: true`.
  - `ArenaScene`: Điều phối sàn đấu, quản lý sprite nhân vật, dọn dẹp đầy đủ ở `SHUTDOWN` và `DESTROY`.
  - `CharacterRig`: Sử dụng `Phaser.GameObjects.Container` tách biệt chuyển động WASD với idle bobbing & combat tweens, có `destroy()` an toàn.
- [x] **Phaser-DOM Overlay Bridge:**
  - `InputFocusManager`: Ngắt phím Phaser (`WASD`, `Space`, Mũi tên) ngay khi người chơi gõ vào `<input>`/`<textarea>`/`.dom-overlay-interactive`, hoàn trả quyền điều khiển phím khi blur.
  - `EventBus`: Truyền tin 2 chiều typed giữa React DOM và Phaser GameObjects.
- [x] **4 Đấu Trường Kỹ Năng (Skill Arenas):**
  - **Reading Arena:** `PassageCodex` hiển thị bài đọc học thuật, tự động cuộn và highlight `<mark>` khi chọn bằng chứng. Hỗ trợ đủ 7 dạng câu hỏi (`tfng`, `mcq`, `gap_fill`, `match_heading`, `match_info`, `map_label`, `short_answer`).
  - **Listening Arena:** `ListeningAudioPlayer` (scrubber, điều tốc $0.75\times - 1.25\times$, cue sync mốc thời gian transcript) + câu hỏi.
  - **Writing Arena:** Task 2 Editor, Live Word Counter ($250+$), đồng hồ 40 phút, bảng điểm 4 tiêu chí rubric.
  - **Speaking Arena:** Phòng thi vấn đáp 3 phần (Part 1, 2, 3), Push-to-Talk STT Adapter (Web Speech API) + fallback gõ bàn phím, Speech Bubble, TTS Examiner.
- [x] **Màn Hình, Catalog & Build:**
  - `TitleScreen`: Đồng bộ lấy danh mục mẫu từ `/api/levels/samples` khi `VITE_USE_API=true` (fallback mượt về `FixtureCatalog`).
  - `CustomForgeModal`: Dán bài đọc tùy ý để tự sinh màn chơi.
  - `OutcomeModal`: Bảng tổng kết thắng/thua, phân tích bằng chứng, điểm số ước lượng.
  - `vite.config.ts`: Đọc `envDir: '../../'`, tách chunk `phaser-engine` & `react-vendor`, đạt `0 secrets` qua `audit:bundle`.
  - `ATTRIBUTION.md`: Đã ghi nhận bản quyền đầy đủ cho toàn bộ assets tại `apps/web/public/assets/ATTRIBUTION.md`.
- [x] **Playwright E2E Suite (`apps/web/e2e/gameplay.spec.ts`):** Đã sửa lỗi selector Q2, bổ sung coverage cho Reading B4.5 & B6.5 (Practice/Exam), Custom Forge, Writing, Speaking, Listening & `MapLabel`.

---

### 2.4. Kho Bài Tập & Dữ Liệu (`corpus/`) — [16/400 HẠT GIỐNG SẴN SÀNG]
- [x] **Ingestion Protocol:** Quy định khai thác tài liệu mở (CC-BY, Public Domain), tuyệt đối không vi phạm bản quyền Cambridge/IDP.
- [x] **16 Màn Chơi Mẫu Curated:** 4 bài đọc, 4 bài nghe, 4 đề viết, 4 chủ đề nói chia đều cho 4 bậc Band tại `corpus/metadata/registry.json`.
- [x] **Script Ingestion Tự Động:** `scripts/ingest-corpus.ts` nạp và kiểm tra Zod + Exact Quote.
- [ ] *(Bước tiếp theo sau khi test pass)*: Mở rộng kho từ 16 bài lên đủ **400+ bài tập** (100 bài mỗi kỹ năng) qua `corpus/sources_queue.json`.

---

### 2.5. Giai Đoạn 2 & 3 (Roadmap Mở Rộng Sau v1) — [0% - ĐÃ CÓ SƠ ĐỒ THIẾT KẾ]
- [ ] **Giai đoạn 2:** Hệ thống Đăng nhập / Tài khoản (`users`), đồng bộ tiến trình học tập (`level_attempts`, `attempt_answers`).
- [ ] **Giai đoạn 3:** Sổ tay từ vựng Spaced Repetition (SRS) với thuật toán SuperMemo-2 (`vocab_cards`).
