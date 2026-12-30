"use client";

import {
  Calendar,
  Camera,
  TrendingUp,
  User,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavTabKey = "today" | "journal" | "scan" | "trends" | "profile";

export interface BottomTabBarProps {
  activeTab?: NavTabKey;
  className?: string;
}

const SIDE_TABS = {
  left: [
    { key: "today" as const, label: "Hôm nay", href: "/", Icon: Calendar },
    {
      key: "journal" as const,
      label: "Nhật ký",
      href: "/journal",
      Icon: UtensilsCrossed,
    },
  ],
  right: [
    {
      key: "trends" as const,
      label: "Xu hướng",
      href: "/trends",
      Icon: TrendingUp,
    },
    { key: "profile" as const, label: "Hồ sơ", href: "/profile", Icon: User },
  ],
};

function resolveActiveTab(pathname: string, explicit?: NavTabKey): NavTabKey {
  if (explicit) return explicit;
  if (pathname.startsWith("/journal")) return "journal";
  if (pathname.startsWith("/scan")) return "scan";
  if (pathname.startsWith("/trends")) return "trends";
  if (pathname.startsWith("/profile")) return "profile";
  return "today";
}

export function BottomTabBar({ activeTab, className }: BottomTabBarProps) {
  const pathname = usePathname() ?? "/";
  const currentTab = resolveActiveTab(pathname, activeTab);

  return (
    <nav
      aria-label="Điều hướng chính"
      className={cn(
        "fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-[#EAECEF] bg-white/92 px-4 pt-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md",
        className,
      )}
    >
      <div className="grid grid-cols-5 items-end pb-2">
        {SIDE_TABS.left.map(({ key, label, href, Icon }) => {
          const isActive = currentTab === key;
          return (
            <Link
              key={key}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-end gap-1 py-1 transition-colors duration-150 ease-out",
                isActive
                  ? "text-[#006C49]"
                  : "text-[#64748B] hover:text-[#0F172A]",
              )}
            >
              <Icon
                className={cn(
                  "size-[22px]",
                  isActive ? "text-[#10B981]" : "text-current",
                )}
                strokeWidth={isActive ? 2.3 : 1.9}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "text-[12px] leading-[14px] tracking-[0.1px]",
                  isActive ? "font-semibold" : "font-medium",
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}

        {/* Nút tròn nổi trung tâm: Chụp -> /scan */}
        <div className="-mt-7 flex flex-col items-center justify-end">
          <Link
            href="/scan"
            aria-label="Chụp ảnh bữa ăn"
            aria-current={currentTab === "scan" ? "page" : undefined}
            className="inline-flex size-14 items-center justify-center rounded-full border-4 border-white bg-[#10B981] text-white shadow-fab transition-transform duration-150 ease-out hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95"
          >
            <Camera className="size-6" strokeWidth={2.2} aria-hidden="true" />
          </Link>
          <span className="mt-1 text-[12px] leading-[14px] font-semibold text-[#0F172A]">
            Chụp
          </span>
        </div>

        {SIDE_TABS.right.map(({ key, label, href, Icon }) => {
          const isActive = currentTab === key;
          return (
            <Link
              key={key}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-end gap-1 py-1 transition-colors duration-150 ease-out",
                isActive
                  ? "text-[#006C49]"
                  : "text-[#64748B] hover:text-[#0F172A]",
              )}
            >
              <Icon
                className={cn(
                  "size-[22px]",
                  isActive ? "text-[#10B981]" : "text-current",
                )}
                strokeWidth={isActive ? 2.3 : 1.9}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "text-[12px] leading-[14px] tracking-[0.1px]",
                  isActive ? "font-semibold" : "font-medium",
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
