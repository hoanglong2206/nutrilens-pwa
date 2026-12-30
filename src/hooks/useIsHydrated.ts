"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Trả về `true` sau khi component đã hydrate trên client, giúp tránh lỗi
 * Hydration Mismatch khi đọc dữ liệu persist từ `localStorage`.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
