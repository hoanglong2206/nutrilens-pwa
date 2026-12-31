"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  AdminTablePageSkeleton,
  LoadingButton,
  RefetchProgressBar,
} from "@/components/loading";
import { AnimatedDialog } from "@/components/ui/AnimatedDialog";
import { cn } from "@/lib/utils";
import { adminService } from "../services/admin.service";
import type {
  AdminPlanTier,
  AdminUserFilter,
  AdminUserItem,
} from "../types";

const UNLIMITED_QUOTA = 999999;
const PAGE_LIMIT = 20;

const FILTER_OPTIONS: ReadonlyArray<{ key: AdminUserFilter; label: string }> = [
  { key: "all", label: "Tất cả" },
  { key: "pro", label: "Gói Pro" },
  { key: "near_limit", label: "Sắp hết lượt AI" },
  { key: "locked", label: "Đang bị khóa" },
];

const AVATAR_TONES = [
  "bg-[#ECFDF5] text-[#006C49]",
  "bg-[#EEF2FF] text-[#4338CA]",
  "bg-[#FFFBEB] text-[#B45309]",
  "bg-[#FFECEC] text-[#BE123C]",
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) {
    sum += id.charCodeAt(i);
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "Chưa ghi nhận";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Chưa ghi nhận";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function AdminUsers() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [filter, setFilter] = useState<AdminUserFilter>("all");
  const [page, setPage] = useState(1);

  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [draftPlan, setDraftPlan] = useState<AdminPlanTier>("personal");
  const [draftLimit, setDraftLimit] = useState<number>(100);
  const [draftCalibration, setDraftCalibration] = useState<boolean>(true);

  const [defaultModalOpen, setDefaultModalOpen] = useState(false);
  const [draftDefaultQuota, setDraftDefaultQuota] = useState<number>(100);
  const [pendingLockId, setPendingLockId] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    text: string;
    variant: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, variant: "success" | "error" = "success") => {
    setToast({ text, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", debouncedQuery, filter, page],
    queryFn: () =>
      adminService.fetchUsers({
        q: debouncedQuery || undefined,
        filter,
        page,
        limit: PAGE_LIMIT,
      }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });

  const updateUserMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      patch: {
        planTier?: AdminPlanTier;
        aiCreditsLimit?: number;
        allowPersonalCalibration?: boolean;
        accountStatus?: "active" | "locked";
      };
    }) => adminService.updateUser(payload.id, payload.patch),
    onSuccess: (_user, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      if (vars.patch.accountStatus) {
        showToast(
          vars.patch.accountStatus === "locked"
            ? "Đã tạm khóa tài khoản người dùng."
            : "Đã mở khóa tài khoản người dùng.",
        );
      } else {
        setEditingUser(null);
        showToast("Đã cập nhật hạn mức và gói cước.");
      }
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : "Không cập nhật được người dùng. Vui lòng thử lại.";
      showToast(msg, "error");
    },
    onSettled: () => {
      setPendingLockId(null);
    },
  });

  const updateDefaultMutation = useMutation({
    mutationFn: (quota: number) => adminService.updateDefaultQuota(quota),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setDefaultModalOpen(false);
      showToast("Đã cập nhật hạn mức AI mặc định.");
    },
    onError: () => {
      showToast("Không lưu được hạn mức mặc định.", "error");
    },
  });

  const openEditModal = (user: AdminUserItem) => {
    setEditingUser(user);
    setDraftPlan(user.planTier);
    setDraftLimit(user.aiCreditsLimit);
    setDraftCalibration(user.allowPersonalCalibration);
  };

  const openDefaultModal = () => {
    setDraftDefaultQuota(usersQuery.data?.defaultMonthlyAiQuota ?? 100);
    setDefaultModalOpen(true);
  };

  const handleToggleLock = (user: AdminUserItem) => {
    if (pendingLockId) return;
    setPendingLockId(user.id);
    updateUserMutation.mutate({
      id: user.id,
      patch: {
        accountStatus: user.accountStatus === "locked" ? "active" : "locked",
      },
    });
  };

  if (usersQuery.isLoading && !usersQuery.data) {
    return <AdminTablePageSkeleton rows={6} />;
  }

  const data = usersQuery.data;
  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const isRefetching = usersQuery.isFetching && !usersQuery.isLoading;

  return (
    <div className="flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-[#EAECEF] bg-white/95 px-6 py-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
              Người dùng & Hạn mức
            </h1>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              Quản lý gói cước, cấp thêm lượt quét AI và kiểm soát truy cập tài
              khoản
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-72 max-w-full">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="admin-users-search"
                name="admin-users-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên hoặc email..."
                aria-label="Tìm tên hoặc email người dùng"
                className="min-h-[38px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] pr-3 pl-9 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={openDefaultModal}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#0F172A] transition-colors hover:border-[#10B981] hover:text-[#006C49]"
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Cấu hình hạn mức mặc định</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div
          role="tablist"
          aria-label="Lọc người dùng"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={filter === opt.key}
              onClick={() => {
                setFilter(opt.key);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                filter === opt.key
                  ? "bg-[#ECFDF5] text-[#006C49] ring-1 ring-[#A7F3D0]"
                  : "border border-[#EAECEF] bg-[#F7F8FA] text-[#64748B] hover:text-[#0F172A]",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-col gap-5 p-6">
        {data && !data.tablesReady ? (
          <div className="flex items-start gap-2.5 rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-[#D97706]"
              aria-hidden="true"
            />
            <span>
              Các cột gói cước/trạng thái mới trên bảng <code>Profile</code>{" "}
              chưa được đồng bộ. Hiện đang hiển thị dữ liệu cơ bản — hãy chạy{" "}
              <code>bunx prisma db push</code> sau khi dừng server để bật đầy đủ
              tính năng khóa & phân gói.
            </span>
          </div>
        ) : null}

        {/* 3 KPI Cards */}
        <section
          aria-label="Tổng quan người dùng"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Tổng người dùng
              </span>
              <Users className="size-4 text-[#006C49]" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[24px] leading-8 font-bold text-[#0F172A] tabular-nums">
                {(data?.kpis.totalUsers ?? 0).toLocaleString("en-US")}
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49] tabular-nums">
                Mặc định {data?.defaultMonthlyAiQuota ?? 100} lượt/tháng
              </span>
            </div>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Tỷ lệ giữ chân 7 ngày (D7)
              </span>
              <TrendingUp
                className="size-4 text-[#10B981]"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[24px] leading-8 font-bold text-[#0F172A] tabular-nums">
                {data?.kpis.d7RetentionPct ?? 0}%
              </span>
              <span className="text-[12px] text-[#64748B]">
                Dựa trên MealLog & hoạt động
              </span>
            </div>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Người dùng chạm ngưỡng ≥ 85%
              </span>
              <AlertTriangle
                className="size-4 text-[#F59E0B]"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[24px] leading-8 font-bold text-[#0F172A] tabular-nums">
                {data?.kpis.nearLimitCount ?? 0} tài khoản
              </span>
              {(data?.kpis.nearLimitCount ?? 0) > 0 ? (
                <span className="rounded-full bg-[#FFEEDE] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                  Cần xem xét
                </span>
              ) : (
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49]">
                  Ổn định
                </span>
              )}
            </div>
          </article>
        </section>

        {/* Users Table */}
        <section
          aria-label="Danh sách người dùng và hạn mức"
          className="relative overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card"
        >
          <RefetchProgressBar active={isRefetching} />

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EAECEF] bg-[#F7F8FA]">
                  <th
                    scope="col"
                    className="whitespace-nowrap px-5 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Người dùng
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Gói cước
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Lượt quét AI (Tháng)
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Bữa đã ghi
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Hoạt động cuối
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-[12px] font-semibold text-[#64748B]"
                  >
                    Trạng thái
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-5 py-3 text-right text-[12px] font-semibold text-[#64748B]"
                  >
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECEF] tabular-nums">
                {users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-[13px] text-[#64748B]"
                    >
                      Không tìm thấy tài khoản nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const isUnlimited = user.aiCreditsLimit >= UNLIMITED_QUOTA;
                    const ratio =
                      !isUnlimited && user.aiCreditsLimit > 0
                        ? user.aiCreditsUsed / user.aiCreditsLimit
                        : 0;
                    const pct = Math.min(100, Math.round(ratio * 100));
                    const isNearLimit = !isUnlimited && ratio >= 0.85;
                    const isWarning = !isUnlimited && ratio >= 0.7 && ratio < 0.85;
                    const isLocked = user.accountStatus === "locked";

                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-[#F7F8FA]/80"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold",
                                getAvatarTone(user.id),
                              )}
                            >
                              {getInitials(user.displayName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                                {user.displayName}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {user.email || `ID: ${user.id.slice(0, 10)}`}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              user.planTier === "pro"
                                ? "bg-[#ECFDF5] text-[#006C49]"
                                : "bg-[#F1F5F9] text-[#475569]",
                            )}
                          >
                            {user.planTier === "pro" ? "Gói Pro" : "Cá nhân"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex w-40 flex-col gap-1">
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <span
                                className={cn(
                                  "font-semibold",
                                  isNearLimit
                                    ? "text-[#DC2626]"
                                    : "text-[#0F172A]",
                                )}
                              >
                                {isUnlimited
                                  ? `${user.aiCreditsUsed} / ∞`
                                  : `${user.aiCreditsUsed} / ${user.aiCreditsLimit}`}
                              </span>
                              {isNearLimit ? (
                                <span className="rounded-full bg-[#FFEEDE] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                                  Sắp hết
                                </span>
                              ) : null}
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-[width] duration-300",
                                  isNearLimit
                                    ? "bg-[#F43F5E]"
                                    : isWarning
                                      ? "bg-[#F59E0B]"
                                      : "bg-[#10B981]",
                                )}
                                style={{
                                  width: isUnlimited ? "18%" : `${pct}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-[13px] text-[#0F172A]">
                          {user.mealCount.toLocaleString("en-US")} bữa
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-[12px] text-[#64748B]">
                          {formatDateTime(user.lastActiveAt)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          {isLocked ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                              <span className="size-1.5 rounded-full bg-[#F43F5E]" />
                              Tạm khóa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#006C49]">
                              <span className="size-2 rounded-full bg-[#10B981]" />
                              Hoạt động
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              className={cn(
                                "rounded-[10px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors",
                                isNearLimit
                                  ? "bg-[#10B981] text-white hover:bg-[#059669]"
                                  : "border border-[#EAECEF] bg-[#F7F8FA] text-[#0F172A] hover:border-[#10B981]",
                              )}
                            >
                              + Lượt AI
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              className="rounded-[10px] border border-[#EAECEF] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A]"
                            >
                              Chi tiết
                            </button>
                            <LoadingButton
                              loading={pendingLockId === user.id}
                              onClick={() => handleToggleLock(user)}
                              className={cn(
                                "min-h-[30px] rounded-[10px] border px-2.5 py-1 text-[12px] font-semibold transition-colors",
                                isLocked
                                  ? "border-[#EAECEF] bg-white text-[#006C49] hover:border-[#10B981]"
                                  : "border-[#EAECEF] bg-white text-[#DC2626] hover:bg-[#FFECEC]",
                              )}
                            >
                              {isLocked ? "Mở khóa" : "Khóa"}
                            </LoadingButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-[#EAECEF] px-5 py-3">
              <span className="text-[12px] text-[#64748B] tabular-nums">
                Trang {page} / {totalPages} ({total} tài khoản)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-[10px] border border-[#EAECEF] bg-white px-3 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-[10px] border border-[#EAECEF] bg-white px-3 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* Modal: Cấp hạn mức & Gói cước */}
      <AnimatedDialog
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        role="dialog"
        ariaLabel="Cấp hạn mức và Gói cước"
        panelClassName="max-w-[420px] p-0 text-left overflow-hidden"
      >
        {editingUser ? (
          <div>
            <div className="flex items-center justify-between border-b border-[#EAECEF] px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-bold text-[#0F172A]">
                  Cấp hạn mức & Gói cước — {editingUser.displayName}
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Đã dùng {editingUser.aiCreditsUsed} lượt tháng này
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setEditingUser(null)}
                className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#F7F8FA]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4 p-5">
              {/* Segmented Plan Tier */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold text-[#64748B]">
                  Gói dịch vụ
                </span>
                <div
                  role="tablist"
                  aria-label="Chọn gói dịch vụ"
                  className="grid grid-cols-2 gap-1 rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] p-1"
                >
                  {(
                    [
                      { key: "personal", label: "Gói Cá nhân" },
                      { key: "pro", label: "Gói Pro" },
                    ] as const
                  ).map((tier) => (
                    <button
                      key={tier.key}
                      type="button"
                      role="tab"
                      aria-selected={draftPlan === tier.key}
                      onClick={() => setDraftPlan(tier.key)}
                      className={cn(
                        "rounded-[8px] py-2 text-[13px] font-semibold transition-colors",
                        draftPlan === tier.key
                          ? "bg-white text-[#0F172A] shadow-sm"
                          : "text-[#64748B] hover:text-[#0F172A]",
                      )}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quota Input + Quick Pills */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="admin-user-quota"
                  className="text-[12px] font-semibold text-[#64748B]"
                >
                  Hạn mức lượt AI tháng này
                </label>
                <input
                  id="admin-user-quota"
                  type="number"
                  min={0}
                  max={UNLIMITED_QUOTA}
                  value={draftLimit}
                  onChange={(e) => {
                    const v = Number.parseInt(e.target.value || "0", 10);
                    setDraftLimit(
                      Number.isFinite(v)
                        ? Math.min(UNLIMITED_QUOTA, Math.max(0, v))
                        : 0,
                    );
                  }}
                  className="min-h-[42px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base font-bold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftLimit((prev) =>
                        Math.min(UNLIMITED_QUOTA, prev + 50),
                      )
                    }
                    className="rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-3 py-1 text-[12px] font-semibold text-[#0F172A] tabular-nums hover:border-[#10B981]"
                  >
                    +50
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftLimit((prev) =>
                        Math.min(UNLIMITED_QUOTA, prev + 100),
                      )
                    }
                    className="rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-3 py-1 text-[12px] font-semibold text-[#0F172A] tabular-nums hover:border-[#10B981]"
                  >
                    +100
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftLimit(UNLIMITED_QUOTA)}
                    className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] font-semibold text-[#006C49] hover:border-[#10B981]"
                  >
                    Không giới hạn
                  </button>
                </div>
              </div>

              {/* Personal Calibration Switch */}
              <div className="flex items-center justify-between gap-3 border-t border-[#EAECEF] pt-3">
                <div>
                  <p className="text-[13px] font-semibold text-[#0F172A]">
                    Cho phép Personal Calibration
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Tự hiệu chỉnh khối lượng theo lịch sử chỉnh sửa
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftCalibration}
                  aria-label="Cho phép Personal Calibration"
                  onClick={() => setDraftCalibration((prev) => !prev)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200",
                    draftCalibration ? "bg-[#10B981]" : "bg-[#CBD5E1]",
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block size-5 rounded-full bg-white shadow transition-transform duration-200",
                      draftCalibration ? "translate-x-5" : "translate-x-0",
                    )}
                  />
                </button>
              </div>

              <LoadingButton
                loading={updateUserMutation.isPending}
                loadingText="Đang lưu..."
                onClick={() =>
                  updateUserMutation.mutate({
                    id: editingUser.id,
                    patch: {
                      planTier: draftPlan,
                      aiCreditsLimit: draftLimit,
                      allowPersonalCalibration: draftCalibration,
                    },
                  })
                }
                className="min-h-[42px] w-full rounded-[12px] bg-[#10B981] text-[13px] font-semibold text-white hover:bg-[#059669]"
              >
                Lưu thay đổi
              </LoadingButton>
            </div>
          </div>
        ) : null}
      </AnimatedDialog>

      {/* Modal: Cấu hình hạn mức mặc định */}
      <AnimatedDialog
        open={defaultModalOpen}
        onClose={() => setDefaultModalOpen(false)}
        role="dialog"
        ariaLabel="Cấu hình hạn mức AI mặc định"
        panelClassName="max-w-[380px] p-0 text-left overflow-hidden"
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#EAECEF] px-5 py-4">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Hạn mức AI mặc định
            </h2>
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => setDefaultModalOpen(false)}
              className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#F7F8FA]"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-default-quota"
                className="text-[12px] font-semibold text-[#64748B]"
              >
                Số lượt quét AI/tháng cho tài khoản mới
              </label>
              <input
                id="admin-default-quota"
                type="number"
                min={1}
                max={UNLIMITED_QUOTA}
                value={draftDefaultQuota}
                onChange={(e) => {
                  const v = Number.parseInt(e.target.value || "1", 10);
                  setDraftDefaultQuota(
                    Number.isFinite(v)
                      ? Math.min(UNLIMITED_QUOTA, Math.max(1, v))
                      : 1,
                  );
                }}
                className="min-h-[42px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base font-bold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>

            <LoadingButton
              loading={updateDefaultMutation.isPending}
              loadingText="Đang lưu..."
              onClick={() => updateDefaultMutation.mutate(draftDefaultQuota)}
              className="min-h-[42px] w-full rounded-[12px] bg-[#10B981] text-[13px] font-semibold text-white hover:bg-[#059669]"
            >
              Lưu hạn mức mặc định
            </LoadingButton>
          </div>
        </div>
      </AnimatedDialog>

      {/* Inline Toast */}
      {toast ? (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2.5 text-[13px] font-medium text-white shadow-xl"
        >
          {toast.variant === "error" ? (
            <AlertCircle className="size-4 text-[#F43F5E]" aria-hidden="true" />
          ) : (
            <Check className="size-4 text-[#10B981]" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}
