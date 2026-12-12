import { useEffect } from "react";
import {
  cancelAnimation,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { motion } from "../theme/motion";

/** Finite presentation value. Business events and route changes stay with callers. */
export function useMotionProgress({
  value = 1,
  from = 0,
  duration = motion.duration.transition,
  delay = 0,
  reduced = false,
  easing = motion.easing.enter,
}: {
  value?: number;
  from?: number;
  duration?: number;
  delay?: number;
  reduced?: boolean;
  easing?: typeof motion.easing.enter;
}) {
  const progress = useSharedValue(from);
  useEffect(() => {
    cancelAnimation(progress);
    progress.set(
      reduced
        ? value
        : withDelay(delay, withTiming(value, { duration, easing })),
    );
    return () => cancelAnimation(progress);
  }, [value, duration, delay, reduced, easing, progress]);
  return progress;
}
