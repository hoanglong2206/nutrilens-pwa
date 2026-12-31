"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerOnlineSnapshot() {
  return true;
}

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-[#FEF3C7] px-4 py-2 text-[12px] leading-4 font-semibold text-[#92400E]"
    >
      <WifiOff className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span>Mất kết nối mạng — dữ liệu sẽ đồng bộ khi có mạng lại</span>
    </div>
  );
}
