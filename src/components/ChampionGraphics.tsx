import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { colors } from "../theme/tokens";
import { motion } from "../theme/motion";

function SpeedLine({ index, active }: { index: number; active: boolean }) {
  const progress = useMotionProgress({
    value: active ? 1 : 0,
    duration: motion.champion.sweep,
    easing: motion.easing.standard,
    delay: index * motion.stagger.accent,
  });
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.sin(progress.get() * Math.PI)) * 0.45,
    transform: [
      { translateX: (progress.get() * 2 - 1) * (index % 2 ? 240 : -240) },
      { rotate: "-12deg" },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: 100 + index * 48,
          left: index % 2 ? "40%" : "-10%",
          width: "70%",
          height: index % 3 === 0 ? 3 : 1,
          backgroundColor: index % 2 ? colors.white : colors.primary,
        },
        style,
      ]}
    />
  );
}

export function ChampionGraphics({
  running,
  active,
}: {
  running: boolean;
  active: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          position: "absolute",
          top: 80,
          right: -100,
          width: "70%",
          height: 280,
          transform: [{ skewY: "-12deg" }],
          backgroundColor: colors.primary,
          opacity: 0.09,
          borderTopWidth: 2,
          borderTopColor: colors.primary,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: 380,
          left: -80,
          width: "75%",
          height: 130,
          transform: [{ skewY: "-12deg" }],
          backgroundColor: colors.white,
          opacity: 0.025,
        }}
      />
      {running &&
        Array.from({ length: 6 }, (_, index) => (
          <SpeedLine key={index} index={index} active={active} />
        ))}
    </View>
  );
}
