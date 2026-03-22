export function HomeMetricsSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 px-4 text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
      <div className="h-4 w-[148px] animate-pulse bg-[#151515]" />
      <span className="text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
        .
      </span>
      <div className="h-4 w-[112px] animate-pulse bg-[#151515]" />
    </div>
  );
}
