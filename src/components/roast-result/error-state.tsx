import Link from "next/link";

export interface RoastResultErrorStateProps {
  message: string;
  routeId: string;
}

export function RoastResultErrorState({
  message,
  routeId,
}: RoastResultErrorStateProps) {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-16 sm:px-6">
        <div className="border border-[#2A2A2A] bg-[#050505] px-6 py-8 sm:px-8 sm:py-10">
          <p className="text-xs text-[#F59E0B] [font-family:var(--font-jetbrains-mono)]">
            $ roast_status
          </p>
          <h1 className="mt-4 text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
            roast failed.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[#D1D5DB] [font-family:var(--font-ibm-plex-mono)]">
            {message}
          </p>
          <p className="mt-3 max-w-2xl text-xs leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            route: <code>{routeId}</code>
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center justify-center whitespace-nowrap border border-[#2A2A2A] bg-white/[0.04] px-4 py-2 text-xs text-[#FAFAFA] transition-colors duration-150 ease-out hover:bg-white/[0.08] [font-family:var(--font-jetbrains-mono)]"
              href="/"
            >
              $ try_again
            </Link>
            <Link
              className="inline-flex items-center justify-center whitespace-nowrap border border-[#2A2A2A] bg-transparent px-4 py-2 text-xs text-[#6B7280] transition-colors duration-150 ease-out hover:text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]"
              href="/leaderboard"
            >
              $ browse_leaderboard
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
