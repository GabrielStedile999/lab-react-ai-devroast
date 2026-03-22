export function RoastResultLoadingSkeleton() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 py-10 sm:px-8 lg:px-20">
        <section className="flex flex-col gap-10 lg:flex-row lg:items-center">
          <div className="h-[180px] w-[180px] animate-pulse rounded-full border border-[#1D1D1D] bg-[#0C0C0C]" />
          <div className="flex flex-1 flex-col gap-4">
            <div className="h-6 w-40 animate-pulse bg-[#121212]" />
            <div className="h-8 w-full max-w-3xl animate-pulse bg-[#141414]" />
            <div className="h-4 w-48 animate-pulse bg-[#111111]" />
            <div className="h-9 w-36 animate-pulse bg-[#101010]" />
          </div>
        </section>

        <div className="h-px w-full bg-[#2A2A2A]" />

        <div className="h-80 animate-pulse border border-[#2A2A2A] bg-[#050505]" />

        <div className="h-px w-full bg-[#2A2A2A]" />

        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              className="flex min-h-36 flex-col gap-3 border border-[#2A2A2A] bg-[#050505] p-5"
              key={`roast-loading-card-${index + 1}`}
            >
              <div className="h-5 w-20 animate-pulse bg-[#121212]" />
              <div className="h-6 w-40 animate-pulse bg-[#151515]" />
              <div className="h-16 w-full animate-pulse bg-[#101010]" />
            </div>
          ))}
        </div>

        <div className="h-px w-full bg-[#2A2A2A]" />

        <div className="h-72 animate-pulse border border-[#2A2A2A] bg-[#101010]" />
      </div>
    </main>
  );
}
