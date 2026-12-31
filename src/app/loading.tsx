import { DashboardSkeleton } from "@/components/loading";

export default function Loading() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F8FA]">
      <DashboardSkeleton />
    </div>
  );
}
