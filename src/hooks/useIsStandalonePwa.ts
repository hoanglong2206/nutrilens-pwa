"use client";

import { useSyncExternalStore } from "react";

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

export interface StandalonePwaState {
  isStandalone: boolean;
  isIos: boolean;
}

const SERVER_SNAPSHOT: StandalonePwaState = {
  isStandalone: false,
  isIos: false,
};

let cachedClientSnapshot: StandalonePwaState = SERVER_SNAPSHOT;

function readClientSnapshot(): StandalonePwaState {
  const nav = window.navigator as NavigatorWithStandalone;
  const isIos =
    /iPad|iPhone|iPod/.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true;

  if (
    cachedClientSnapshot.isStandalone === isStandalone &&
    cachedClientSnapshot.isIos === isIos
  ) {
    return cachedClientSnapshot;
  }

  cachedClientSnapshot = { isStandalone, isIos };
  return cachedClientSnapshot;
}

function getServerSnapshot(): StandalonePwaState {
  return SERVER_SNAPSHOT;
}

function subscribe(onStoreChange: () => void): () => void {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", onStoreChange);
  return () => {
    mediaQuery.removeEventListener("change", onStoreChange);
  };
}

/**
 * Kiểm tra ứng dụng đang chạy ở chế độ PWA Standalone (đã thêm vào Màn hình chính)
 * hay mở trực tiếp trên trình duyệt iOS Safari.
 */
export function useIsStandalonePwa(): StandalonePwaState {
  return useSyncExternalStore(subscribe, readClientSnapshot, getServerSnapshot);
}
