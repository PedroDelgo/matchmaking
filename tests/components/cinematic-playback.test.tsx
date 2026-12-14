import { act, renderHook } from "@testing-library/react-native";
import { useCinematicPlayback } from "../../src/features/brand/useCinematicPlayback";
import { motion } from "../../src/theme/motion";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
const advance = async (ms: number) => {
  await act(() => jest.advanceTimersByTime(ms));
};

test("only ended releases normal playback; duplicate events and callbacks finish once", async () => {
  const done = jest.fn();
  const { result } = await renderHook(() =>
    useCinematicPlayback({ ready: true, reduced: false, onComplete: done }),
  );
  await act(() => result.current.playing());
  await advance(4000);
  expect(result.current.phase).toBe("playing");
  expect(done).not.toHaveBeenCalled();
  await act(() => {
    result.current.ended();
    result.current.ended();
  });
  expect(result.current.phase).toBe("awaiting-app");
  await advance(0);
  expect(result.current.phase).toBe("transitioning");
  await act(() => {
    result.current.ended();
    result.current.playing();
  });
  expect(result.current.phase).toBe("transitioning");
  await act(() => {
    result.current.transitionComplete();
    result.current.transitionComplete();
  });
  await advance(20000);
  expect(done).toHaveBeenCalledTimes(1);
});

test("last frame waits for the application and then transitions without restarting", async () => {
  const done = jest.fn();
  const { result, rerender } = await renderHook<
    ReturnType<typeof useCinematicPlayback>,
    { ready: boolean }
  >(
    ({ ready }) =>
      useCinematicPlayback({
        ready: true,
        reduced: false,
        exitEnabled: ready,
        onComplete: done,
      }),
    { initialProps: { ready: false } },
  );
  await act(() => result.current.ended());
  await advance(1000);
  expect(result.current.phase).toBe("awaiting-app");
  await rerender({ ready: true });
  await advance(0);
  expect(result.current.phase).toBe("transitioning");
  await act(() => result.current.transitionComplete());
  expect(done).toHaveBeenCalledTimes(1);
});

test("application and missing transition events have bounded waits", async () => {
  const done = jest.fn();
  const { result } = await renderHook(() =>
    useCinematicPlayback({
      ready: true,
      reduced: false,
      exitEnabled: false,
      onComplete: done,
    }),
  );
  await act(() => result.current.ended());
  await advance(motion.cinematic.applicationTimeout - 1);
  expect(result.current.phase).toBe("awaiting-app");
  await advance(1);
  expect(result.current.phase).toBe("transitioning");
  await advance(motion.cinematic.transition + motion.cinematic.transitionGrace);
  expect(done).toHaveBeenCalledTimes(1);
});

test.each(["autoplay-rejected", "media-error", "interrupted"])(
  "%s uses a finite fallback and late ended does not reopen it",
  async (reason) => {
    const done = jest.fn();
    const { result } = await renderHook(() =>
      useCinematicPlayback({ ready: true, reduced: false, onComplete: done }),
    );
    await act(() => {
      result.current.fail(reason);
      result.current.ended();
    });
    expect(result.current.reason).toBe(reason);
    await advance(0);
    await advance(
      motion.cinematic.transition + motion.cinematic.transitionGrace,
    );
    await act(() => result.current.ended());
    expect(result.current.phase).toBe("completed");
    expect(done).toHaveBeenCalledTimes(1);
  },
);

test.each([false, true])(
  "startup/playback watchdog is only a failure escape; playing=%s",
  async (playing) => {
    const done = jest.fn();
    const { result } = await renderHook(() =>
      useCinematicPlayback({ ready: true, reduced: false, onComplete: done }),
    );
    if (playing) await act(() => result.current.playing());
    const timeout = playing
      ? motion.cinematic.playbackTimeout
      : motion.cinematic.startupTimeout;
    await advance(timeout - 1);
    expect(result.current.phase).toBe(playing ? "playing" : "preparing");
    await advance(1);
    expect(result.current.reason).toBe(
      playing ? "playback-timeout" : "startup-timeout",
    );
    await advance(0);
    await advance(620);
    expect(done).toHaveBeenCalledTimes(1);
  },
);

test("unknown preference waits; reduced motion during playback stops the sequence", async () => {
  const done = jest.fn();
  const { result, rerender } = await renderHook<
    ReturnType<typeof useCinematicPlayback>,
    { ready: boolean; reduced: boolean }
  >(
    ({ ready, reduced }) =>
      useCinematicPlayback({ ready, reduced, onComplete: done }),
    { initialProps: { ready: false, reduced: false } },
  );
  await advance(20000);
  expect(result.current.phase).toBe("preparing");
  await rerender({ ready: true, reduced: false });
  await act(() => result.current.playing());
  await rerender({ ready: true, reduced: true });
  expect(result.current.reason).toBe("reduced-motion");
  await advance(0);
  await advance(0);
  expect(done).toHaveBeenCalledTimes(1);
});

test("unmount cancels watchdogs, delayed release and completion", async () => {
  const done = jest.fn();
  const cleared = jest.spyOn(global, "clearTimeout");
  const { result, unmount } = await renderHook(() =>
    useCinematicPlayback({
      ready: true,
      reduced: false,
      exitEnabled: false,
      onComplete: done,
    }),
  );
  await act(() => result.current.ended());
  await unmount();
  expect(cleared).toHaveBeenCalled();
  await advance(30000);
  expect(done).not.toHaveBeenCalled();
  cleared.mockRestore();
});
