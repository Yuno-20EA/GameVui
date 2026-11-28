# CORPUS VAULT & WEB BROWSER INGESTION PROTOCOL
> **Quyền Hạn Từ Lập Trình Viên (Developer Authorization):** Nhà phát triển (Dev) **CHO PHÉP & ỦY QUYỀN** cho AI Agent toàn quyền truy cập trình duyệt mạng (`search_web`, web browsing, open-access scholarly APIs) để thu thập, tìm kiếm và trích xuất mọi nguồn tư liệu khoa học, bài báo, bài giảng, bài nghiên cứu và diễn văn tiếng Anh hợp pháp phục vụ việc xây dựng kho tàng bài tập lớn (tối thiểu 100+ bài cho mỗi kỹ năng).

---

## 1. Mục Tiêu & Chỉ Tiêu Kho Dữ Liệu (Corpus Quota)

Kho dữ liệu này được lưu trữ độc lập tại thư mục `corpus/` (tách biệt hoàn toàn với mã nguồn ứng dụng và các fixture test nhỏ tại `fixtures/`):

| Kỹ Năng | Chỉ Tiêu Tối Thiểu | Nguồn Dữ Liệu Khai Thác Qua Trình Duyệt | Định Dạng Lưu Trữ |
| :--- | :--- | :--- | :--- |
| **Reading** | **100+ bài đọc** | PLOS ONE, Frontiers Journals, Nature Communications OA, Science Journal for Kids, PubMed Central | Văn bản đã chuẩn hóa NFKC + 5-10 câu hỏi có `exactQuote` |
| **Listening** | **100+ bài nghe** | Wikisource Speeches, Internet Archive audio transcripts, University OpenCourseWare, TED Talks (CC) | Audio transcript + mốc thời gian (timestamps) + câu hỏi |
| **Writing (Task 2)** | **100+ đề bài** | Báo cáo chính sách OECD/UNESCO, khảo sát xã hội học, bài xã luận khoa học mở | Đề bài Task 2 + Dàn ý lập luận + Bài mẫu các band |
| **Speaking** | **100+ chủ đề** | Phỏng vấn học thuật, hội thoại đời sống, chuyên đề nghiên cứu liên ngành | 3 phần (Part 1, Part 2, Part 3) + Danh mục câu hỏi |

---

## 2. Cấu Trúc Thư Mục Ngăn Chứa Độc Lập (`corpus/`)

```
d:/GameVui/corpus/
├── reading/
│   ├── band_4_5/             # 25+ bài đọc sơ cấp (A2-B1)
│   ├── band_5_5/             # 25+ bài đọc trung cấp (B1-B2)
│   ├── band_6_5/             # 25+ bài đọc học thuật (B2-C1)
│   └── band_7_5_plus/        # 25+ bài đọc chuyên sâu (C1-C2)
├── listening/
│   ├── band_4_5/             # 25+ transcript đối thoại đời sống & hướng dẫn
│   ├── band_5_5/             # 25+ transcript bài nói thông tin công cộng
│   ├── band_6_5/             # 25+ transcript bài thảo luận học thuật nhóm
│   └── band_7_5_plus/        # 25+ transcript bài giảng chuyên ngành độc thoại
├── writing/
│   ├── band_4_5/
│   ├── band_5_5/
│   ├── band_6_5/
│   └── band_7_5_plus/
├── speaking/
│   ├── band_4_5/
│   ├── band_5_5/
│   ├── band_6_5/
│   └── band_7_5_plus/
└── metadata/
    ├── registry.json         # Danh mục SHA-256 hash của toàn bộ 400+ bài
    └── licenses.json         # Bằng chứng giấy phép Open Access (CC-BY / Public Domain)
```

---

## 3. Chỉ Dẫn Dành Riêng Cho Agent Khi Thu Thập Dữ Liệu Qua Trình Duyệt

Khi nhận lệnh thu thập hoặc mở rộng kho bài tập, Agent **PHẢI** thực hiện theo quy trình 5 bước sau:

```mermaid
flowchart TD
    Step1["1. Xác định Band & Kỹ Năng Cần Thu Thập"] --> Step2["2. Sử dụng search_web / Browser mở các nền tảng Open Access"]
    Step2 --> Step3["3. Kiểm tra Giấy phép (Bắt buộc CC-BY, CC0 hoặc Public Domain)"]
    Step3 --> Step4["4. Chuẩn hóa Văn Bản qua normalizeSourceText()"]
    Step4 --> Step5["5. Sinh Câu Hỏi & Anchor Bằng Chứng exactQuote"]
    Step5 --> Step6["6. Lưu file JSON vào đúng thư mục con trong corpus/"]
```

### Bước 1: Khai Thác Nền Tảng Hợp Lệ Qua Trình Duyệt
Agent được phép truy cập và cào dữ liệu từ các nền tảng sau:
- **PLOS ONE & PLOS Sustainability:** `plos.org` (Tất cả bài viết đều là CC-BY 4.0).
- **Frontiers In Ecology / Psychology / Young Minds:** `frontiersin.org`.
- **arXiv.org:** Tìm kiếm các bài review paper có phần dẫn nhập dễ tiếp cận.
- **PubMed Central Open Access Subset (PMC):** Tra cứu nghiên cứu sức khỏe cộng đồng.
- **Wikisource Speeches Portal:** Trích xuất các bài diễn văn thuộc phạm vi công cộng.
- **Project Gutenberg / Internet Archive:** Văn bản lịch sử và văn hóa tự do bản quyền.

> [!CAUTION]
> **Tuyệt đối không:** Cào các đề thi có bản quyền từ các trang lậu của Cambridge, IDP, British Council (Vi phạm điều cấm số 3 trong `rule.md`). Chỉ sử dụng tài liệu khoa học mở và bài báo thực tế để tạo đề thi phong cách IELTS.

### Bước 2: Quy Chuẩn File Dữ Liệu Đầu Ra Cho Từng Bài (`.json`)
Mỗi bài tập lưu trong `corpus/` phải tuân thủ schema JSON chặt chẽ:
```json
{
  "corpusId": "READING_B65_001",
  "skill": "reading",
  "targetBand": 6.5,
  "source": {
    "title": "Cognitive Fatigue and Economic Decision-Making",
    "authors": ["Mullette-Gillman et al."],
    "publisher": "PLOS ONE",
    "doi": "10.1371/journal.pone.0132022",
    "license": "CC-BY 4.0",
    "url": "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0132022"
  },
  "content": {
    "title": "...",
    "passage": "..."
  },
  "questions": [
    {
      "id": "q1",
      "type": "tfng",
      "prompt": "...",
      "answer": "FALSE",
      "evidence": {
        "ref": "Paragraph 2",
        "exactQuote": "..."
      }
    }
  ],
  "lexicalNotes": [
    {
      "term": "destabilize",
      "pos": "verb",
      "definition": "To cause something to become unstable or unreliable.",
      "bandLevel": 6.5
    }
  ]
}
```

### Bước 3: Đảm Bảo Tính Bất Biến Về Bằng Chứng (Evidence Invariant)
- Với mọi câu hỏi đọc hiểu (`reading`) hoặc nghe hiểu (`listening`), trường `exactQuote` trong `evidence` **BẮT BUỘC PHẢI TỒN TẠI NGUYÊN VĂN** trong văn bản bài đọc `content.passage`.
- Agent sau khi thu thập và trích xuất câu hỏi phải tự chạy hàm so khớp chuỗi để đảm bảo `exactQuote` xuất hiện đúng 100% trong đoạn văn trước khi ghi file.

---

## 4. Tự Động Hóa Ingestion (Ingestion Pipeline Script)

Trong Phase 2 của dự án, một script tiện ích `scripts/ingest-corpus.ts` sẽ được xây dựng để:
1. Đọc danh sách các URL/DOIs từ `corpus/sources_queue.json`.
2. Tự động tải nội dung XML/HTML mở qua API hoặc trình duyệt.
3. Chạy chuẩn hóa Unicode NFKC, loại bỏ thẻ HTML rác.
4. Điều phối LLM ở chế độ cấu trúc JSON để sinh bộ câu hỏi IELTS tương ứng theo từng Band mục tiêu.
5. Kiểm định chứng cứ và phân loại vào đúng thư mục con (`band_4_5/`, `band_6_5/`, v.v.).
