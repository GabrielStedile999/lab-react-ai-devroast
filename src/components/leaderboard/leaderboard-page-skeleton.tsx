export function LeaderboardPageSkeleton() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <header className="flex flex-col gap-4 px-4">
          <div className="h-4 w-32 animate-pulse bg-[#101010]" />
          <div className="h-10 w-96 max-w-full animate-pulse bg-[#151515]" />
          <div className="h-5 w-full max-w-2xl animate-pulse bg-[#111111]" />
        </header>

        <section className="grid gap-6 px-4 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
            <div className="flex items-center justify-between border-b border-[#2A2A2A] px-5 py-4">
              <div className="h-4 w-24 animate-pulse bg-[#131313]" />
              <div className="h-3 w-20 animate-pulse bg-[#111111]" />
            </div>
            <div className="p-5">
              <div className="h-[320px] animate-pulse border border-[#2A2A2A] bg-[#050505]" />
            </div>
          </div>

          <div className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#050505] px-5 py-6">
            <div className="h-3 w-24 animate-pulse bg-[#121212]" />
            <div className="h-7 w-28 animate-pulse bg-[#151515]" />
            <div className="h-12 w-full animate-pulse bg-[#111111]" />
            <div className="h-4 w-32 animate-pulse bg-[#0F0F0F]" />
          </div>
        </section>

        <section className="flex flex-col gap-6 px-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3">
              <div className="h-5 w-48 animate-pulse bg-[#151515]" />
              <div className="h-4 w-72 max-w-full animate-pulse bg-[#111111]" />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
            <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
              <div className="grid h-10 grid-cols-[50px_70px_minmax(0,1fr)_100px] items-center gap-6 border-b border-[#2A2A2A] bg-[#0F0F0F] px-5">
                <div className="h-3 w-4 animate-pulse bg-[#1A1A1A]" />
                <div className="h-3 w-10 animate-pulse bg-[#1A1A1A]" />
                <div className="h-3 w-12 animate-pulse bg-[#1A1A1A]" />
                <div className="ml-auto h-3 w-10 animate-pulse bg-[#1A1A1A]" />
              </div>

              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  className="flex items-center gap-6 border-b border-[#2A2A2A] px-5 py-4"
                  key={`leaderboard-page-skeleton-row-${index + 1}`}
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

          <div className="mx-auto h-4 w-56 max-w-full animate-pulse bg-[#111111]" />
        </section>
      </div>
    </main>
  );
}
