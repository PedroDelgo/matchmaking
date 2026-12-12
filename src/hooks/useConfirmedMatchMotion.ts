import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { matchWinnerSequence } from "../theme/motion";
import { useCompetitionSequence } from "./useCompetitionSequence";
import { useMotionPreference } from "./useReducedMotion";

/** Observe the official result only. Revisions/receipt delivery are not events. */
export function useConfirmedMatchMotion(
  fingerprint: string | null,
  visible: boolean,
) {
  const preference = useMotionPreference();
  const latest = useRef(fingerprint);
  const [observation, setObservation] = useState({
    input: fingerprint,
    seen: fingerprint,
    visible,
    focused: true,
    serial: 0,
    event: null as string | null,
  });
  // Adjust the presentation when its inputs change, before committing a frame.
  // Suppressed previews retain the last observed official result until released.
  if (observation.input !== fingerprint || observation.visible !== visible) {
    const changed = observation.seen !== fingerprint;
    const start = observation.focused && visible && !!fingerprint && changed;
    const serial = observation.serial + (start ? 1 : 0);
    setObservation({
      ...observation,
      input: fingerprint,
      visible,
      seen: visible || !observation.focused ? fingerprint : observation.seen,
      serial,
      event:
        !visible || !fingerprint || !observation.focused
          ? null
          : start
            ? `${serial}:${fingerprint}`
            : observation.event,
    });
  }
  useEffect(() => {
    latest.current = fingerprint;
  }, [fingerprint]);
  useFocusEffect(
    useCallback(() => {
      setObservation((previous) =>
        previous.focused && previous.seen === latest.current && !previous.event
          ? previous
          : { ...previous, focused: true, seen: latest.current, event: null },
      );
      return () => {
        setObservation((previous) => ({
          ...previous,
          focused: false,
          seen: latest.current,
          event: null,
        }));
      };
    }, []),
  );
  const sequence = useCompetitionSequence({
    runKey: observation.event ?? "static-result",
    active: !!observation.event && visible && observation.focused,
    steps: matchWinnerSequence,
    ...preference,
  });
  return {
    phase: sequence.phase,
    reduced: preference.reduced || !preference.ready,
  };
}
