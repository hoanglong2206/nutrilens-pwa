"use client";

interface LogoutCardProps {
  onLogout: () => void;
}

export function LogoutCard({ onLogout }: LogoutCardProps) {
  return (
    <div className="mt-3 overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card">
      <button
        type="button"
        onClick={onLogout}
        className="flex min-h-[52px] w-full items-center justify-center px-4 py-3 text-center text-[15px] leading-5 font-semibold text-[#DC2626] transition-colors hover:bg-[#FFECEC]/50 active:scale-[0.99]"
      >
        Đăng xuất
      </button>
    </div>
  );
}
