"use client";

import {
  Activity,
  BookOpen,
  Cpu,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { ADMIN_ROUTES } from "@/constant/routes";
import { cn } from "@/lib/utils";
import { adminService } from "../../services/admin.service";

const NAV_ITEMS = [
  {
    href: ADMIN_ROUTES.OVERVIEW,
    label: "Tổng quan & Hệ thống",
    Icon: LayoutDashboard,
    exact: true,
    ready: true,
  },
  {
    href: ADMIN_ROUTES.AI_PROVIDERS,
    label: "AI Providers & Models",
    Icon: Cpu,
    exact: false,
    ready: true,
  },
  {
    href: ADMIN_ROUTES.TOKENS,
    label: "Token & Nhật ký Quét",
    Icon: ScrollText,
    exact: false,
    ready: true,
  },
  {
    href: ADMIN_ROUTES.USERS,
    label: "Người dùng & Hạn mức",
    Icon: Users,
    exact: false,
    ready: true,
  },
  {
    href: ADMIN_ROUTES.CATALOG,
    label: "Từ điển & Hiệu chỉnh",
    Icon: BookOpen,
    exact: false,
    ready: true,
  },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await adminService.logout();
    } finally {
      router.push(ADMIN_ROUTES.LOGIN);
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-dvh bg-[#F7F8FA] text-[#0F172A]">
      {/* Sidebar cố định 240px */}
      <aside className="sticky top-0 flex h-dvh w-[240px] shrink-0 flex-col border-r border-[#EAECEF] bg-white">
        {/* Brand header — xếp gọn tránh tuyệt đối đè chữ PROD */}
        <div className="flex items-center gap-2.5 border-b border-[#EAECEF] px-4 py-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#10B981] text-[13px] font-bold text-white shadow-sm">
            NL
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] leading-4 font-bold text-[#0F172A]">
              NutriLens Admin
            </p>
            <span className="mt-1 inline-flex items-center rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] leading-[12px] font-bold tracking-[0.4px] text-[#006C49]">
              {process.env.NODE_ENV === "production" ? "PROD" : "LOCAL"}
            </span>
          </div>
        </div>

        {/* Navigation 5 mục */}
        <nav
          aria-label="Điều hướng quản trị"
          className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            if (!item.ready) {
              return (
                <div
                  key={item.href}
                  title="Sẽ triển khai ở Đợt Admin-2"
                  className="flex cursor-not-allowed items-center justify-between gap-2 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[#94A3B8]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#94A3B8]">
                    Sắp có
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-[#ECFDF5] font-semibold text-[#006C49]"
                    : "text-[#475569] hover:bg-[#F7F8FA] hover:text-[#0F172A]",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    isActive ? "text-[#10B981]" : "text-[#64748B]",
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer trạng thái hệ thống + đăng xuất */}
        <div className="flex flex-col gap-2 border-t border-[#EAECEF] p-3">
          <div className="flex items-center gap-2 rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5]/60 px-3 py-2">
            <Activity
              className="size-3.5 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-[#002113]">
                Hệ thống sẵn sàng
              </p>
              <p className="truncate text-[10px] text-[#006C49]">
                AES-256-GCM • HMAC Auth
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3 py-2 text-[12px] font-semibold text-[#64748B] transition-colors hover:border-[#FCA5A5] hover:bg-[#FFECEC] hover:text-[#DC2626] disabled:opacity-60"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>{loggingOut ? "Đang đăng xuất..." : "Đăng xuất Admin"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
