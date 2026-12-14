import React from "react";
import { Image, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import {
  useCinematicPlayback,
  type CinematicIntroProps,
} from "../features/brand/useCinematicPlayback";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { motion } from "../theme/motion";

/** Native keeps a finite static brand fallback; no web/video library import. */
export function CinematicIntro(props: CinematicIntroProps) {
  const { phase } = useCinematicPlayback({ ...props, videoSupported: false });
  const { width } = useWindowDimensions();
  const opacity = useMotionProgress({
    from: 1,
    value: phase === "transitioning" ? 0 : 1,
    duration: motion.cinematic.transition,
    reduced: props.reduced,
  });
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      testID="brand-intro"
      accessibilityRole="progressbar"
      accessibilityLabel="Matchmaking. A disputa começa."
      accessibilityValue={{ text: phase }}
      aria-valuetext={phase}
      style={[s.overlay, style]}
    >
      {props.ready && !props.reduced && (
        <Image
          source={require("../../assets/brand/logo.png")}
          resizeMode="contain"
          accessible={false}
          style={{ width: Math.min(560, width - 48), height: 190 }}
        />
      )}
    </Animated.View>
  );
}
const s = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
});
