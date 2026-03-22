export function HomeLeaderboardPreviewSkeleton() {
  return (
    <section className="flex flex-col gap-6 px-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <div className="h-5 w-48 animate-pulse bg-[#151515]" />
          <div className="h-4 w-72 max-w-full animate-pulse bg-[#111111]" />
        </div>
        <div className="h-8 w-28 animate-pulse border border-[#2A2A2A] bg-[#101010]" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
        <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
          <div className="grid h-10 grid-cols-[50px_70px_minmax(0,1fr)_100px] items-center gap-6 border-b border-[#2A2A2A] bg-[#0F0F0F] px-5">
            <div className="h-3 w-4 animate-pulse bg-[#1A1A1A]" />
            <div className="h-3 w-10 animate-pulse bg-[#1A1A1A]" />
            <div className="h-3 w-12 animate-pulse bg-[#1A1A1A]" />
            <div className="ml-auto h-3 w-10 animate-pulse bg-[#1A1A1A]" />
          </div>

          {Array.from({ length: 3 }).map((_, index) => (
            <div
              className="flex items-center gap-6 border-b border-[#2A2A2A] px-5 py-4"
              key={`home-leaderboard-skeleton-${index + 1}`}
            >
              <div className="h-4 w-5 animate-pulse bg-[#131313]" />
              <div className="h-4 w-10 animate-pulse bg-[#131313]" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-4 w-full animate-pulse bg-[#161616]" />
                <div className="h-4 w-3/4 animate-pulse bg-[#121212]" />
              </div>
              <div className="h-4 w-14 animate-pulse bg-[#131313]" />
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center gap-4 border border-[#2A2A2A] bg-[#050505] px-6 py-8">
          <div className="h-3 w-28 animate-pulse bg-[#131313]" />
          <div className="h-[180px] w-[180px] animate-pulse rounded-full border border-[#1D1D1D] bg-[#0C0C0C]" />
        </div>
      </div>

      <div className="mx-auto h-4 w-72 max-w-full animate-pulse bg-[#111111]" />
    </section>
  );
}
