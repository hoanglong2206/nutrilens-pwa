import { Skeleton } from "./Skeleton";

/**
 * Bộ Skeleton cho Mobile PWA khớp sát tỷ lệ viewport 390x844 (Zero CLS, không đè BottomTabBar).
 */
export function DashboardSkeleton() {
  return (
    <div
      aria-label="Đang tải trang Hôm nay"
      className="flex flex-1 flex-col"
    >
      {/* Header */}
      <div className="border-b border-[#EAECEF] bg-[#F7F8FA] px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between pt-1">
          <div className="flex flex-col gap-1.5">
            <Skeleton radius="full" className="h-3.5 w-28" />
            <Skeleton radius="full" className="h-7 w-32" />
          </div>
          <Skeleton radius="full" className="h-8 w-20" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4 pb-24">
        {/* Daily Energy Card (title, ring + remaining, 3 macro bars below) */}
        <div className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <Skeleton radius="full" className="h-4 w-36" />
            <Skeleton radius="full" className="h-3.5 w-20" />
          </div>
          <div className="flex items-center gap-5">
            <Skeleton radius="full" className="size-[104px] shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton radius="full" className="h-3.5 w-16" />
              <Skeleton radius="full" className="h-8 w-28" />
              <Skeleton radius="full" className="h-3 w-36" />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <Skeleton radius="full" className="h-3 w-full" />
            <Skeleton radius="full" className="h-3 w-full" />
            <Skeleton radius="full" className="h-3 w-full" />
          </div>
        </div>

        {/* Quick Log Strip */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Skeleton radius="full" className="h-3 w-20" />
            <Skeleton radius="full" className="h-3 w-24" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            <Skeleton radius="full" className="h-9 w-36 shrink-0" />
            <Skeleton radius="full" className="h-9 w-32 shrink-0" />
            <Skeleton radius="full" className="h-9 w-28 shrink-0" />
          </div>
        </div>

        {/* 3 MealCards */}
        <div className="flex flex-col gap-2.5">
          <Skeleton radius="full" className="h-5 w-32" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-3 shadow-card"
            >
              <Skeleton radius="xl" className="size-14 shrink-0" />
              <div className="flex flex-1 flex-col gap-2 pt-0.5">
                <div className="flex justify-between gap-2">
                  <Skeleton radius="full" className="h-4 w-36" />
                  <Skeleton radius="full" className="h-4 w-16" />
                </div>
                <Skeleton radius="full" className="h-3 w-24" />
                <Skeleton radius="full" className="h-3 w-44" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function JournalSkeleton() {
  return (
    <div aria-label="Đang tải Nhật ký" className="flex flex-1 flex-col">
      <div className="border-b border-[#EAECEF] bg-[#F7F8FA] px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between pt-1">
          <Skeleton radius="full" className="h-7 w-28" />
          <Skeleton radius="full" className="h-9 w-32" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-24">
        {/* Segmented Control */}
        <Skeleton radius="full" className="h-11 w-full" />

        {/* Weekly Adherence Strip */}
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="grid grid-cols-7 gap-2">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <Skeleton key={d} radius="xl" className="h-14 w-full" />
            ))}
          </div>
          <Skeleton radius="full" className="mt-3 h-3.5 w-48" />
        </div>

        {/* Search + chips */}
        <Skeleton radius="xl" className="h-11 w-full" />
        <div className="flex gap-2">
          <Skeleton radius="full" className="h-8 w-20" />
          <Skeleton radius="full" className="h-8 w-24" />
          <Skeleton radius="full" className="h-8 w-20" />
        </div>

        {/* Meal list */}
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-3 shadow-card"
            >
              <Skeleton radius="xl" className="size-14 shrink-0" />
              <div className="flex flex-1 flex-col gap-2 pt-0.5">
                <div className="flex justify-between gap-2">
                  <Skeleton radius="full" className="h-4 w-32" />
                  <Skeleton radius="full" className="h-4 w-16" />
                </div>
                <Skeleton radius="full" className="h-3 w-28" />
                <Skeleton radius="full" className="h-3 w-40" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TrendsSkeleton() {
  return (
    <div aria-label="Đang tải Xu hướng" className="flex flex-1 flex-col">
      <div className="border-b border-[#EAECEF] bg-[#F7F8FA] px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between gap-2 pt-1">
          <Skeleton radius="full" className="h-7 w-28" />
          <Skeleton radius="full" className="h-9 w-44" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4 pb-24">
        {/* Calorie Bar Chart Card */}
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-end justify-between pb-4">
            <div className="flex flex-col gap-1.5">
              <Skeleton radius="full" className="h-3 w-24" />
              <Skeleton radius="full" className="h-7 w-32" />
            </div>
            <Skeleton radius="full" className="h-6 w-20" />
          </div>
          <div className="flex h-40 items-end gap-2.5 px-1">
            {[55, 78, 62, 90, 48, 72, 66].map((h, i) => (
              <Skeleton
                key={i}
                radius="md"
                className="flex-1"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        {/* Macro Consistency Card */}
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <Skeleton radius="full" className="h-4 w-36" />
          <div className="mt-3 flex flex-col gap-3">
            <Skeleton radius="full" className="h-3 w-full" />
            <Skeleton radius="full" className="h-3 w-full" />
            <Skeleton radius="full" className="h-3 w-full" />
          </div>
        </div>

        {/* Weight Trend Card */}
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-center justify-between pb-3">
            <Skeleton radius="full" className="h-6 w-28" />
            <Skeleton radius="full" className="h-8 w-24" />
          </div>
          <Skeleton radius="xl" className="h-36 w-full" />
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-label="Đang tải Hồ sơ" className="flex flex-1 flex-col">
      <div className="border-b border-[#EAECEF] bg-[#F7F8FA] px-4 pb-3 pt-safe">
        <div className="pt-1">
          <Skeleton radius="full" className="h-7 w-24" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4 pb-24">
        {/* Identity Card */}
        <div className="rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-center gap-3 pb-4">
            <Skeleton radius="full" className="size-12 shrink-0" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton radius="full" className="h-5 w-32" />
              <Skeleton radius="full" className="h-4 w-28" />
            </div>
            <Skeleton radius="full" className="h-6 w-12" />
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-[#EAECEF] pt-3">
            <Skeleton radius="xl" className="h-12 w-full" />
            <Skeleton radius="xl" className="h-12 w-full" />
            <Skeleton radius="xl" className="h-12 w-full" />
          </div>
        </div>

        {/* 3 Settings Groups */}
        {[2, 3, 3].map((rows, groupIdx) => (
          <div key={groupIdx} className="flex flex-col gap-1.5">
            <Skeleton radius="full" className="ml-1 h-3 w-32" />
            <div className="divide-y divide-[#EAECEF] rounded-[20px] border border-[#EAECEF] bg-white px-4 shadow-card">
              {Array.from({ length: rows }).map((_, rowIdx) => (
                <div
                  key={rowIdx}
                  className="flex min-h-[52px] items-center justify-between gap-3 py-3"
                >
                  <Skeleton radius="full" className="h-4 w-40" />
                  <Skeleton radius="full" className="h-6 w-16" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MealDetailSkeleton() {
  return (
    <div
      aria-label="Đang tải Chi tiết bữa ăn"
      className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F8FA]"
    >
      <Skeleton radius="md" className="h-[236px] w-full rounded-none" />

      <div className="-mt-5 flex flex-1 flex-col gap-5 rounded-t-[24px] bg-[#F7F8FA] px-4 pt-3 pb-28 shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
        <div className="mx-auto h-1 w-10 rounded-full bg-[#CBD5E1]" />

        {/* Macro Summary Strip */}
        <div className="rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-center justify-between pb-3">
            <Skeleton radius="full" className="h-7 w-28" />
            <div className="flex gap-1.5">
              <Skeleton radius="full" className="h-6 w-14" />
              <Skeleton radius="full" className="h-6 w-16" />
              <Skeleton radius="full" className="h-6 w-14" />
            </div>
          </div>
          <Skeleton radius="full" className="h-9 w-full" />
        </div>

        {/* Ingredients List */}
        <div className="flex flex-col gap-2.5">
          <div className="flex justify-between">
            <Skeleton radius="full" className="h-4 w-36" />
            <Skeleton radius="full" className="h-5 w-24" />
          </div>
          <div className="divide-y divide-[#EAECEF] rounded-[16px] border border-[#EAECEF] bg-white px-3.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between py-3.5"
              >
                <Skeleton radius="full" className="h-4 w-36" />
                <div className="flex gap-2">
                  <Skeleton radius="md" className="h-7 w-14" />
                  <Skeleton radius="full" className="h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Note & Hidden Calories */}
        <Skeleton radius="2xl" className="h-20 w-full" />
        <Skeleton radius="2xl" className="h-32 w-full" />
      </div>
    </div>
  );
}
