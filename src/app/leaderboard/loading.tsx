import { HomeLeaderboardPreviewSkeleton } from "@/components/home";

export default function LeaderboardLoading() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3">
          <div className="h-10 w-96 max-w-full animate-pulse bg-[#121212]" />
          <div className="h-5 w-full max-w-2xl animate-pulse bg-[#101010]" />
        </div>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="h-[320px] animate-pulse border border-[#2A2A2A] bg-[#050505]" />
          <div className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#050505] px-5 py-6">
            <div className="h-3 w-24 animate-pulse bg-[#121212]" />
            <div className="h-7 w-28 animate-pulse bg-[#151515]" />
            <div className="h-12 w-full animate-pulse bg-[#111111]" />
            <div className="h-4 w-32 animate-pulse bg-[#0F0F0F]" />
          </div>
        </section>

        <HomeLeaderboardPreviewSkeleton />
      </div>
    </main>
  );
}
