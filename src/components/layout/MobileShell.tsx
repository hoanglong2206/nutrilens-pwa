import type { ReactNode } from "react";
import {
  BottomTabBar,
  type NavTabKey,
} from "@/components/layout/BottomTabBar";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { cn } from "@/lib/utils";

export interface MobileShellProps {
  children: ReactNode;
  header?: ReactNode;
  showBottomBar?: boolean;
  activeTab?: NavTabKey;
  className?: string;
  mainClassName?: string;
}

export function MobileShell({
  children,
  header,
  showBottomBar = true,
  activeTab,
  className,
  mainClassName,
}: MobileShellProps) {
  return (
    <div
      className={cn(
        "relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F8FA] text-[#0F172A]",
        className,
      )}
    >
      <OfflineBanner />
      {header}
      <main
        className={cn(
          "flex flex-1 flex-col px-4 pt-4",
          showBottomBar ? "pb-32" : "pb-8",
          mainClassName,
        )}
      >
        {children}
      </main>
      {showBottomBar ? <BottomTabBar activeTab={activeTab} /> : null}
    </div>
  );
}
