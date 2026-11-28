# AGENT WORKFLOW & PRE-CODE GENERATION PROTOCOL

> **BẮT BUỘC (MANDATORY):** Mọi AI Agent / Developer trước khi sinh bất kỳ dòng code nào, chỉnh sửa bất kỳ tệp tin nào, hoặc đề xuất thay đổi kiến trúc trong dự án IELTS QUEST đều **PHẢI** đọc và tuân thủ nghiêm ngặt các quy tắc dưới đây.

---

## 1. Danh sách Tệp Kiểm Tra Bắt Buộc Trước Khi Sinh Code (Pre-Code Reading Checklist)

Trước khi thực hiện bất kỳ lệnh chỉnh sửa (`edit_file`, `write_file`) hoặc chạy code, Agent **PHẢI ĐỌC LẠI** các tệp sau theo thứ tự ưu tiên:

1. **`rule.md`** (System Invariants & Immutable Constraints):
   - Đảm bảo tính bất biến: Không để LLM sinh code game; chỉ sinh `LevelSpec` JSON hợp lệ.
   - Evidence Anchoring: Không tin `start/end` của LLM; luôn dùng `{ref, exactQuote}` đối chiếu qua `packages/shared`.
   - Bảo mật & Quyền riêng tư: Không lọt API key ra `apps/web/`; không lưu raw audio; không nhúng đề bản quyền.
   - Mathematical Contracts: Công thức máu $\text{hpMax}(N, b)$, tính đơn điệu, $N \ge 1$.
   - Tần suất xác minh: Luôn chạy `npm run typecheck && npm test` sau mỗi sửa đổi.

2. **`code_quality_clean_architecture_rules.md`** (Clean Architecture & TS Hygiene):
   - Luồng phụ thuộc 1 chiều: `packages/shared` KHÔNG ĐƯỢC import từ `apps/web` hay `apps/api`.
   - Strict TypeScript: `strict: true`, `noUncheckedIndexedAccess: true`, tuyệt đối ZERO `any` (dùng `unknown` + Zod `.safeParse()`).
   - Adapter Pattern: Mọi I/O ngoại vi (`LlmClient`, `CacheStore`, `SttAdapter`, `SpeechOutAdapter`) phải qua interface.
   - Error Handling: Không dùng khối `catch {}` rỗng; ánh xạ lỗi thành typed application errors.

3. **`system_architecture_mermaid_diagrams.md`** (Kiến trúc Hệ thống & Sơ đồ ERD):
   - Kiểm tra xem component / route / table sắp sửa có làm lệch sơ đồ kiến trúc không.
   - Tuân thủ cấu trúc ERD 3 giai đoạn (GĐ 1: Guest/Cache/Logs -> GĐ 2: Users/Attempts -> GĐ 3: SRS).

4. **`corpus/INGESTION_PROTOCOL.md`** (Quyền Hạn Truy Cập Trình Duyệt & Kho Bài Tập 100+ Màn Chơi):
   - **Ủy quyền:** Dev đã cho phép Agent toàn quyền truy cập trình duyệt mạng (`search_web`, browser tools) để thu thập bài báo, nghiên cứu khoa học mở phục vụ kho 100+ bài tập cho mỗi kỹ năng.
   - **Tách biệt dữ liệu:** Dữ liệu kho bài tập được lưu trữ tại `corpus/`, tách biệt với mã nguồn và fixtures.
   - **Bản quyền:** Chỉ khai thác tài liệu Open Access (CC-BY, Public Domain), tuyệt đối không cào đề thi bản quyền.

---

## 2. Quy Tắc Sinh Code Không Vi Phạm (Zero-Violation Rules)

### Quy tắc 1: Kiểm soát Input & Focus Bàn phím (`InputFocusManager`)
Mọi component DOM Overlay có chứa `<input>`, `<textarea>`, `contenteditable`:
- Phải gắn class `.dom-overlay-interactive`.
- Khi focus: Tắt toàn bộ keyboard capture của Phaser (`WASD`, mũi tên, phím Space).
- Khi blur: Trả lại quyền điều khiển phím cho Phaser Canvas.

### Quy tắc 2: Phân tầng Tailwind CSS & Pointer-Events
- Container bao quanh DOM Overlay: `fixed inset-0 pointer-events-none z-20`.
- Các hộp thoại (Dialogs), thanh máu HUD, bảng câu hỏi, nút bấm: `pointer-events-auto`.
- Không tạo các lớp overlay vô hình chặn chuột khiến người chơi không click được vào game canvas bên dưới.

### Quy tắc 3: Thiết kế Database & Drizzle ORM
- Khóa chính luôn là `UUIDv7` (hoặc `UUIDv4`).
- Cột lưu `LevelSpec` là `JSONB` với index duy nhất trên `(source_hash, schema_version)`.
- Không tạo quan hệ cứng yêu cầu `user_id` trong v1 (phải dùng `guest_id` từ `anonymous_sessions`).
- Mọi bảng đều phải có `created_at` dạng `timestamp with time zone` (`timestamptz`).

### Quy tắc 4: Báo cáo Nghiệm thu (Verification Output Format)
Sau mỗi tác vụ hoàn thành, Agent bắt buộc phải xuất thông tin theo định dạng:
1. **Files modified:** Danh sách tệp đã chỉnh sửa/tạo mới kèm đường dẫn link `file://`.
2. **Exact verification command run & result:** Lệnh kiểm tra đã chạy (`npm run typecheck`, `npm test`, linter) và kết quả chi tiết.
3. **Any unresolved edge cases:** Liệt kê các trường hợp biên hoặc rủi ro tiềm ẩn chưa được xử lý.
