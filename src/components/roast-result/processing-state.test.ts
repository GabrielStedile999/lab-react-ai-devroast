import assert from "node:assert/strict";
import test from "node:test";

import { startProcessingPolling } from "./processing-polling";

function createSchedulerSpy() {
  const scheduled: Array<{
    callback: () => void;
    canceled: boolean;
    delayMs: number;
  }> = [];

  return {
    schedule(callback: () => void, delayMs: number) {
      const task = {
        callback,
        canceled: false,
        delayMs,
      };

      scheduled.push(task);

      return {
        cancel() {
          task.canceled = true;
        },
      };
    },
    scheduled,
  };
}

test("startProcessingPolling keeps scheduling while active and stops after cleanup", async () => {
  const scheduler = createSchedulerSpy();
  let polls = 0;

  const stop = startProcessingPolling({
    poll: async () => {
      polls += 1;
    },
    pollAfterMs: 250,
    schedule: scheduler.schedule,
  });

  assert.equal(scheduler.scheduled.length, 1);
  assert.equal(scheduler.scheduled[0]?.delayMs, 250);

  await scheduler.scheduled[0]?.callback();

  assert.equal(polls, 1);
  assert.equal(scheduler.scheduled.length, 2);

  stop();

  assert.equal(scheduler.scheduled[1]?.canceled, true);

  await scheduler.scheduled[1]?.callback();

  assert.equal(polls, 1);
  assert.equal(scheduler.scheduled.length, 2);
});

test("startProcessingPolling does not overlap in-flight polls", async () => {
  const scheduler = createSchedulerSpy();
  let polls = 0;
  let resolveCurrentPoll: (() => void) | undefined;

  startProcessingPolling({
    poll: () => {
      polls += 1;

      return new Promise<void>((resolve) => {
        resolveCurrentPoll = resolve;
      });
    },
    pollAfterMs: 100,
    schedule: scheduler.schedule,
  });

  assert.equal(scheduler.scheduled.length, 1);

  const firstRun = scheduler.scheduled[0]?.callback();

  assert.equal(polls, 1);
  assert.equal(scheduler.scheduled.length, 1);

  await scheduler.scheduled[0]?.callback();

  assert.equal(polls, 1);
  assert.equal(scheduler.scheduled.length, 1);

  resolveCurrentPoll?.();
  await firstRun;

  assert.equal(scheduler.scheduled.length, 2);
});
