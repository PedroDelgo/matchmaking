import { useCallback, useEffect, useReducer, useRef } from "react";
import { motion } from "../../theme/motion";

export type CinematicPhase =
  | "preparing"
  | "playing"
  | "awaiting-app"
  | "fallback"
  | "transitioning"
  | "completed";
type State = { phase: CinematicPhase; reason: string | null };
type Event =
  | { type: "playing" | "ended" | "release" | "complete" }
  | { type: "fallback"; reason: string };

function reducer(state: State, event: Event): State {
  const mediaActive = ["preparing", "playing"].includes(state.phase);
  if (event.type === "playing" && state.phase === "preparing")
    return { ...state, phase: "playing" };
  if (event.type === "ended" && mediaActive)
    return { ...state, phase: "awaiting-app" };
  if (
    event.type === "fallback" &&
    (mediaActive ||
      (event.reason === "reduced-motion" && state.phase === "awaiting-app"))
  )
    return { phase: "fallback", reason: event.reason };
  if (
    event.type === "release" &&
    ["awaiting-app", "fallback"].includes(state.phase)
  )
    return { ...state, phase: "transitioning" };
  if (event.type === "complete" && state.phase === "transitioning")
    return { ...state, phase: "completed" };
  return state;
}

export interface CinematicIntroProps {
  ready: boolean;
  reduced: boolean;
  exitEnabled?: boolean;
  onComplete: () => void;
}

/** Presentation only. Media events drive completion; timers bound failures. */
export function useCinematicPlayback({
  ready,
  reduced,
  exitEnabled = true,
  onComplete,
  videoSupported = true,
}: CinematicIntroProps & { videoSupported?: boolean }) {
  const [state, dispatch] = useReducer(reducer, {
    phase: "preparing",
    reason: null,
  });
  const complete = useRef(onComplete);
  const notified = useRef(false);
  useEffect(() => {
    complete.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    if (!ready) return;
    if (reduced || !videoSupported)
      dispatch({
        type: "fallback",
        reason: reduced ? "reduced-motion" : "native-static",
      });
  }, [ready, reduced, videoSupported]);
  useEffect(() => {
    if (!ready || reduced || !videoSupported) return;
    if (!["preparing", "playing"].includes(state.phase)) return;
    const timer = setTimeout(
      () =>
        dispatch({
          type: "fallback",
          reason:
            state.phase === "preparing"
              ? "startup-timeout"
              : "playback-timeout",
        }),
      state.phase === "preparing"
        ? motion.cinematic.startupTimeout
        : motion.cinematic.playbackTimeout,
    );
    return () => clearTimeout(timer);
  }, [state.phase, ready, reduced, videoSupported]);
  useEffect(() => {
    if (!["awaiting-app", "fallback"].includes(state.phase)) return;
    const timer = setTimeout(
      () => dispatch({ type: "release" }),
      exitEnabled ? 0 : motion.cinematic.applicationTimeout,
    );
    return () => clearTimeout(timer);
  }, [state.phase, exitEnabled]);
  const transitionDuration = reduced ? 0 : motion.cinematic.transition;
  useEffect(() => {
    if (state.phase !== "transitioning") return;
    // A missing transitionend (hidden tab/disabled CSS) must not trap the app.
    const timer = setTimeout(
      () => dispatch({ type: "complete" }),
      transitionDuration
        ? transitionDuration + motion.cinematic.transitionGrace
        : 0,
    );
    return () => clearTimeout(timer);
  }, [state.phase, transitionDuration]);
  useEffect(() => {
    if (state.phase !== "completed" || notified.current) return;
    notified.current = true;
    complete.current();
  }, [state.phase]);
  const playing = useCallback(() => dispatch({ type: "playing" }), []);
  const ended = useCallback(() => dispatch({ type: "ended" }), []);
  const fail = useCallback(
    (reason: string) => dispatch({ type: "fallback", reason }),
    [],
  );
  const transitionComplete = useCallback(
    () => dispatch({ type: "complete" }),
    [],
  );
  return {
    ...state,
    transitionDuration,
    playing,
    ended,
    fail,
    transitionComplete,
  };
}
