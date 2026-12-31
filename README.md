# NutriLens AI

Mobile Web App (PWA) tối ưu cho **iOS Safari** giúp đo dinh dưỡng (**Calo, Đạm, Tinh bột, Chất béo**) từ ảnh chụp bữa ăn Việt Nam, đi kèm **Desktop Admin Web 5 trang (`/admin/*`)** quản trị AI Providers, Token/Chi phí, Người dùng/Hạn mức và Từ điển `FoodCatalog` + `pgvector`.

## Bắt đầu nhanh (với Bun)

Cài đặt dependencies:

```bash
bun install
```

Cấu hình biến môi trường từ `.env.example` (`DATABASE_URL`, `DIRECT_URL`, Supabase Storage, `SINGLE_USER_MODE`, `APP_ENCRYPTION_KEY`, `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD`).

> **Quan trọng:** Toàn bộ API Key AI (Google Gemini, OpenAI, Anthropic, Ollama), lựa chọn model Vision/Fallback/Embedding và cờ/ngưỡng pipeline **không đặt trong `.env`** mà được cấu hình 100% trực tiếp trên trang Quản trị `/admin/ai-providers` và `/admin/catalog` (mã hóa **AES-256-GCM** trong PostgreSQL).

Đồng bộ database & seed từ điển 102 món Việt (dừng server local trước khi chạy trên Windows):

```bash
bunx prisma generate
bunx prisma db push
bun prisma/seed.ts
```

Chạy môi trường phát triển:

```bash
bun run dev
```

- **Mobile PWA**: [http://localhost:3000](http://localhost:3000) (viewport chuẩn `390x844`)
- **Admin Web**: [http://localhost:3000/admin](http://localhost:3000/admin) (đăng nhập bằng `ADMIN_PASSWORD`, viewport chuẩn `1440x900`)

Sau khi nhập API Key trên `/admin/ai-providers`, chạy backfill vector `768d` trực tiếp bằng nút **Chạy Backfill Embedding** trên `/admin/catalog` hoặc CLI:

```bash
bun prisma/backfill-embeddings.ts
```

## Các lệnh kiểm tra chuẩn

```bash
bun run check       # chạy đủ: tsc --noEmit + lint + bun test + build
bunx tsc --noEmit
bun run lint
bun test
bun run build
```

## Tài liệu quản trị & Kiến trúc

- Quy tắc bắt buộc cho AI Agent: [AGENT.md](AGENT.md)
- Tổng quan nghiệp vụ (Mobile + Admin): [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md)
- Hệ thống thiết kế: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- Quy chuẩn mã nguồn: [docs/CODE_STANDARD.md](docs/CODE_STANDARD.md)
- Quy trình làm việc & kiểm thử: [docs/AGENT_WORKFLOW.md](docs/AGENT_WORKFLOW.md)
- Đặc tả Pipeline Chuẩn hóa Dinh dưỡng: [docs/NUTRITION_PIPELINE_SPEC.md](docs/NUTRITION_PIPELINE_SPEC.md)
