# NutriLens AI

Mobile Web App (PWA) tối ưu cho iOS Safari giúp đo dinh dưỡng (**Calo, Đạm, Tinh bột, Chất béo**) từ ảnh chụp bữa ăn Việt Nam.

## Bắt đầu nhanh (với Bun)

Cài đặt dependencies:

```bash
bun install
```

Chạy môi trường phát triển:

```bash
bun run dev
```

Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt (khuyến nghị viewport `390x844` cho chế độ di động).

## Các lệnh kiểm tra chuẩn

```bash
bunx tsc --noEmit
bun run lint
bun run build
```

## Tài liệu quản trị & Kiến trúc

- Quy tắc bắt buộc cho AI Agent: [AGENT.md](AGENT.md)
- Tổng quan nghiệp vụ: [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md)
- Hệ thống thiết kế: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- Quy chuẩn mã nguồn: [docs/CODE_STANDARD.md](docs/CODE_STANDARD.md)
- Quy trình kiểm thử: [docs/AGENT_WORKFLOW.md](docs/AGENT_WORKFLOW.md)
