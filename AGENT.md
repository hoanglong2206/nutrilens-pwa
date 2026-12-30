# AGENT.md — Nguồn quy tắc duy nhất cho AI Agent (NutriLens AI)

> **QUY TẮC BẮT BUỘC**: Trước khi tạo, sửa hoặc viết bất kỳ dòng code nào trong dự án **NutriLens AI**, AI Agent **BẮT BUỘC** phải đọc đầy đủ 3 tài liệu cốt lõi sau:
>
> 1. [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — Hệ thống token màu sắc, chữ viết, khoảng cách, Shared Components và đặc tả `BottomTabBar`.
> 2. [`docs/CODE_STANDARD.md`](docs/CODE_STANDARD.md) — Kiến trúc Feature-Based, chuẩn phân tầng thư mục, quy tắc `tabular-nums`, 100% tiếng Việt tự nhiên và tính động dinh dưỡng từ `items`.
> 3. [`docs/AGENT_WORKFLOW.md`](docs/AGENT_WORKFLOW.md) — Quy trình 4 bước thực thi với `bun`/`bunx`, kiểm tra biên dịch và nghiệm thu trực quan ở viewport `390x844`.

Để nắm luồng nghiệp vụ và phạm vi màn hình, đọc thêm [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md).

> **Lưu ý Next.js (gộp từ `AGENTS.md`)**: Phiên bản Next.js hiện tại (v16+) có nhiều thay đổi API và quy ước so với các bản cũ. Trước khi viết code dùng API của Next.js, hãy tra cứu trực tiếp tài liệu đi kèm tại `node_modules/next/dist/docs/` và lưu ý các cảnh báo deprecated / upgrade reminders của `next dev` / `next build`.

---

## Bản đồ kiến trúc thư mục (Feature-Based + Server tách biệt)

```text
src/
├── app/                        # Next.js App Router — CHỈ làm vỏ định tuyến mỏng, render Container từ @/features/*
├── features/                   # Các tính năng nghiệp vụ theo mô hình Feature-Based
│   └── <feature-name>/
│       ├── <FeatureName>.tsx   # Container Component (chỉ nối hooks, stores và ghép layout)
│       ├── index.ts            # Barrel export công khai
│       ├── types.ts            # TypeScript types/interfaces riêng của feature
│       ├── hooks/              # Custom hooks (React Query, state, form)
│       ├── services/           # Tầng gọi API dùng @/lib/axios/client
│       ├── stores/             # Zustand store cục bộ (chỉ tạo khi feature cần)
│       └── components/<group>/ # Presentational components chia theo nhóm UI
├── components/                 # Shared UI toàn app (ui/, layout/, nutrition/)
├── domain/                     # Pure TS entities & công thức tính dinh dưỡng dùng chung (Frontend & Server)
├── hooks/                      # Shared custom hooks toàn app (VD: useIsStandalonePwa)
├── constant/                   # Hằng số toàn app (routes.ts, query-keys.ts, nutrition.ts)
├── lib/                        # Cấu hình thư viện dùng chung (utils.ts, axios/, react-query/)
├── stores/                     # Global Zustand stores
└── server/                     # Tầng Backend (tách rời Frontend, dùng từ Đợt 5)
    ├── application/            # Use-cases, DTOs, Zod Schemas
    └── infrastructure/         # Prisma, Gemini SDK, Storage adapters
```

---

## Chốt chặn kiểm soát nhanh (Non-Negotiables)

- **Package Manager**: Bắt buộc dùng `bun` / `bunx` cho mọi thao tác cài gói, chạy script và kiểm thử (tuyệt đối không dùng `npm` / `npx`).
- **Nền tảng mục tiêu**: Mobile Web App (PWA) tối ưu cho **iOS Safari** (`390x844`, `viewport-fit=cover`, không tự zoom ô input, tôn trọng `safe-area-inset`).
- **Kiến trúc sạch**: `src/app/**/page.tsx` chỉ là vỏ định tuyến mỏng; UI không gọi trực tiếp Prisma hay Gemini SDK.
- **Số liệu chuẩn xác**: Mọi số đo (calo, gram, cân nặng, phần trăm) bắt buộc có class `tabular-nums`; tổng calo & macro luôn tính động từ mảng `items`.
- **Ngôn ngữ**: Giao diện 100% tiếng Việt tự nhiên (**Đạm / Tinh bột / Chất béo**).
- **Hoàn thành Task**: Chỉ báo xong khi `bunx tsc --noEmit`, `bun run build` sạch lỗi và đã kiểm tra trực quan trên trình duyệt tích hợp ở viewport `390x844`.
