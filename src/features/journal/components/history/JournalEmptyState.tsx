"use client";

interface JournalEmptyStateProps {
  onSwitchToPresets: () => void;
}

export function JournalEmptyState({
  onSwitchToPresets,
}: JournalEmptyStateProps) {
  return (
    <section aria-label="Trạng thái trống nhật ký">
      <article className="flex flex-col items-center gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-6 text-center shadow-card">
        <div className="flex size-16 items-center justify-center rounded-full border border-[#EAECEF] bg-[#F1F5F9]">
          <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="5"
              y="7"
              width="22"
              height="20"
              rx="4"
              stroke="#64748B"
              strokeWidth="2"
              fill="#FFFFFF"
            />
            <path d="M5 13H27" stroke="#EAECEF" strokeWidth="2" />
            <circle
              cx="23"
              cy="23"
              r="8"
              fill="#ECFDF5"
              stroke="#10B981"
              strokeWidth="2"
            />
            <circle cx="23" cy="23" r="4" stroke="#006C49" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="flex max-w-[290px] flex-col gap-1">
          <h2 className="text-[15px] leading-5 font-bold text-[#0F172A]">
            Nhật ký bữa ăn đang trống
          </h2>
          <p className="text-[13px] leading-[18px] text-[#64748B]">
            Mọi bữa ăn đã lưu sẽ hiển thị theo từng ngày để bạn dễ tra cứu và
            bấm Ăn lại chỉ trong 1 chạm.
          </p>
        </div>

        <button
          type="button"
          onClick={onSwitchToPresets}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#EAECEF] bg-white px-4 py-2 text-[13px] leading-4 font-semibold text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95"
        >
          Chuyển sang tạo Món quen
        </button>
      </article>
    </section>
  );
}
