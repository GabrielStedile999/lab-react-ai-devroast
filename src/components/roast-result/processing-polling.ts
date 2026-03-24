export interface ProcessingPollingTaskHandle {
  cancel(): void;
}

export interface StartProcessingPollingOptions {
  poll: () => Promise<void>;
  pollAfterMs: number;
  schedule: (
    callback: () => void | Promise<void>,
    delayMs: number,
  ) => ProcessingPollingTaskHandle;
}

export function startProcessingPolling(
  options: StartProcessingPollingOptions,
): () => void {
  const { poll, pollAfterMs, schedule } = options;

  let active = true;
  let inFlight = false;
  let currentTask: ProcessingPollingTaskHandle | undefined;

  const scheduleNext = () => {
    currentTask = schedule(async () => {
      if (!active || inFlight) {
        return;
      }

      inFlight = true;

      try {
        await poll();
      } finally {
        inFlight = false;

        if (active) {
          scheduleNext();
        }
      }
    }, pollAfterMs);
  };

  scheduleNext();

  return () => {
    active = false;
    currentTask?.cancel();
  };
}
