"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  type ProcessingPollingTaskHandle,
  startProcessingPolling,
} from "./processing-polling";

export interface RoastResultProcessingStateProps {
  pollAfterMs: number;
  routeId: string;
}

export interface StartRoastResultProcessingRefreshOptions {
  clearTimeout?: (timer: ReturnType<typeof window.setTimeout>) => void;
  pollAfterMs: number;
  refresh: () => void;
  setTimeout?: (
    callback: () => void | Promise<void>,
    delayMs: number,
  ) => ReturnType<typeof window.setTimeout>;
}

export function startRoastResultProcessingRefresh({
  clearTimeout = window.clearTimeout,
  pollAfterMs,
  refresh,
  setTimeout = window.setTimeout,
}: StartRoastResultProcessingRefreshOptions): () => void {
  return startProcessingPolling({
    poll: async () => {
      refresh();
    },
    pollAfterMs,
    schedule: (callback, delayMs): ProcessingPollingTaskHandle => {
      const timer = setTimeout(callback, delayMs);

      return {
        cancel() {
          clearTimeout(timer);
        },
      };
    },
  });
}

export function RoastResultProcessingState({
  pollAfterMs,
  routeId,
}: RoastResultProcessingStateProps) {
  const router = useRouter();

  useEffect(() => {
    return startRoastResultProcessingRefresh({
      pollAfterMs,
      refresh: () => {
        router.refresh();
      },
    });
  }, [pollAfterMs, router]);

  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-16 sm:px-6">
        <div className="border border-[#2A2A2A] bg-[#050505] px-6 py-8 sm:px-8 sm:py-10">
          <p className="text-xs text-[#10B981] [font-family:var(--font-jetbrains-mono)]">
            $ roast_status
          </p>
          <h1 className="mt-4 text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
            roasting in progress...
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            We are processing <code>{routeId}</code> now. This page refreshes
            automatically as soon as the mock analysis pipeline finishes.
          </p>

          <div className="mt-8 flex items-center gap-4">
            <div className="size-3 animate-pulse rounded-full bg-[#10B981]" />
            <div className="h-px flex-1 bg-[#1F2937]" />
            <div className="size-3 animate-pulse rounded-full bg-[#10B981] [animation-delay:160ms]" />
            <div className="h-px flex-1 bg-[#1F2937]" />
            <div className="size-3 animate-pulse rounded-full bg-[#374151] [animation-delay:320ms]" />
          </div>
        </div>
      </div>
    </main>
  );
}
