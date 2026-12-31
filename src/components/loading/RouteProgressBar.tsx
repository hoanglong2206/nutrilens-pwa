"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";

interface NavigationProgressStore {
  active: boolean;
  progress: number;
  start: () => void;
  setProgress: (value: number) => void;
  done: () => void;
}

export const useNavigationProgress = create<NavigationProgressStore>((set) => ({
  active: false,
  progress: 0,
  start: () => set({ active: true, progress: 12 }),
  setProgress: (value) =>
    set((state) => ({
      progress: state.active ? Math.min(99, Math.max(state.progress, value)) : 0,
    })),
  done: () => set({ active: false, progress: 0 }),
}));

/**
 * Thanh tiến trình điều hướng mảnh 2.5px màu Emerald cố định sát đỉnh màn hình.
 * Tự kích hoạt khi click `<a href="...">` nội bộ khác route hiện tại,
 * tự hoàn tất 100% rồi fade-out khi `usePathname()` / `useSearchParams()` đổi (timeout an toàn 8s).
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";
  const routeSignature = `${pathname}?${searchKey}`;

  const active = useNavigationProgress((state) => state.active);
  const progress = useNavigationProgress((state) => state.progress);
  const start = useNavigationProgress((state) => state.start);
  const setProgress = useNavigationProgress((state) => state.setProgress);
  const done = useNavigationProgress((state) => state.done);

  const [finishing, setFinishing] = useState(false);
  const lastSignatureRef = useRef(routeSignature);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  // Chạy mượt lên ~85% khi đang điều hướng
  useEffect(() => {
    if (!active) {
      clearTimers();
      return;
    }

    trickleRef.current = setInterval(() => {
      const current = useNavigationProgress.getState().progress;
      if (current >= 85) return;
      const step = current < 45 ? 10 : current < 70 ? 5 : 2;
      setProgress(Math.min(85, current + step));
    }, 180);

    safetyTimerRef.current = setTimeout(() => {
      clearTimers();
      setFinishing(true);
      finishTimerRef.current = setTimeout(() => {
        setFinishing(false);
        done();
      }, 220);
    }, 8_000);

    return clearTimers;
  }, [active, done, setProgress]);

  // Hoàn tất ngay khi route thực sự thay đổi
  useEffect(() => {
    if (lastSignatureRef.current === routeSignature) return;
    lastSignatureRef.current = routeSignature;

    if (!useNavigationProgress.getState().active) return;

    clearTimers();
    const rafId = window.requestAnimationFrame(() => {
      setFinishing(true);
      finishTimerRef.current = setTimeout(() => {
        setFinishing(false);
        done();
      }, 200);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [done, routeSignature]);

  // Bắt click các liên kết nội bộ <a href="...">
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      setFinishing(false);
      start();
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [start]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  if (!active && !finishing) return null;

  const displayWidth = finishing ? 100 : Math.max(progress, 8);

  return (
    <div
      role="progressbar"
      aria-label="Đang chuyển trang"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(displayWidth)}
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2.5px] bg-transparent"
    >
      <div
        className="h-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.55)] transition-all duration-200 ease-out motion-reduce:transition-none"
        style={{
          width: `${displayWidth}%`,
          opacity: finishing ? 0 : 1,
        }}
      />
    </div>
  );
}
