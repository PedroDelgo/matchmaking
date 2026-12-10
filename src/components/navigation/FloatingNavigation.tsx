import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router, usePathname } from "expo-router";
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Icon, Text } from "../ui";
import { colors, fonts, tokens } from "../../theme/tokens";
import { motion } from "../../theme/motion";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { activeDestination, destinations } from "./destinations";

const AnimatedLabel = Animated.createAnimatedComponent(Text);

export function FloatingNavigation() {
  const path = usePathname();
  const selected = activeDestination(path);
  const [width, setWidth] = useState(0);
  return (
    <View testID="floating-navigation" style={s.capsule}>
      <View
        accessibilityRole="tablist"
        accessibilityLabel="Navegação principal"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={s.track}
      >
        <ActiveIndicator index={selected} slot={width / destinations.length} />
        {destinations.map((item, index) => (
          <FloatingItem
            key={item.href}
            item={item}
            active={selected === index}
            onPress={() => {
              if (path !== item.href) router.navigate(item.href);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function ActiveIndicator({ index, slot }: { index: number; slot: number }) {
  const reduced = useReducedMotion();
  const position = useSharedValue(Math.max(0, index) * slot);
  const previous = useRef({ index, slot });
  useEffect(() => {
    const target = Math.max(0, index) * slot;
    const measuredOrResized = previous.current.slot !== slot;
    const previouslyUnselected = previous.current.index < 0;
    previous.current = { index, slot };
    cancelAnimation(position);
    position.set(
      reduced || index < 0 || measuredOrResized || previouslyUnselected
        ? target
        : withTiming(target, {
            duration: motion.duration.selection,
            easing: motion.easing.enter,
          }),
    );
    return () => cancelAnimation(position);
  }, [index, slot, reduced, position]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: position.get() }],
  }));
  return (
    <Animated.View
      testID="navigation-indicator"
      pointerEvents="none"
      accessible={false}
      aria-hidden
      style={[
        s.indicator,
        {
          width: Math.max(0, slot - tokens.spacing.sm),
          opacity: index < 0 || !slot ? 0 : 1,
        },
        animated,
      ]}
    >
      <View style={s.accent} />
    </Animated.View>
  );
}

function FloatingItem({
  item,
  active,
  onPress,
}: {
  item: (typeof destinations)[number];
  active: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const emphasis = useSharedValue(active ? motion.scale.selected : 1);
  const selection = useSharedValue(active ? 1 : 0);
  const selectedColor = useAnimatedStyle(() => ({
    color: interpolateColor(
      selection.get(),
      [0, 1],
      [colors.inverseMuted, colors.primary],
    ),
  }));
  const scale = useAnimatedStyle(() => ({
    transform: [{ scale: emphasis.get() }],
  }));
  useEffect(() => {
    emphasis.set(
      reduced
        ? active
          ? motion.scale.selected
          : 1
        : withTiming(active ? motion.scale.selected : 1, {
            duration: motion.duration.selection,
            easing: motion.easing.enter,
          }),
    );
    selection.set(
      reduced
        ? Number(active)
        : withTiming(Number(active), { duration: motion.duration.micro }),
    );
    return () => {
      cancelAnimation(emphasis);
      cancelAnimation(selection);
    };
  }, [active, reduced, emphasis, selection]);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      aria-selected={active}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        s.item,
        hovered && !active && s.hovered,
        focused && s.focused,
        pressed && {
          opacity: tokens.interaction.pressedOpacity,
          transform: [{ scale: reduced ? 1 : motion.scale.pressed }],
        },
      ]}
    >
      <Animated.View style={scale}>
        <Icon
          name={item.icon}
          size={tokens.navigation.iconSize}
          color={active ? colors.primary : colors.inverseMuted}
        />
      </Animated.View>
      <AnimatedLabel
        testID="navigation-label"
        variant="caption"
        style={[s.label, selectedColor]}
      >
        {item.label}
      </AnimatedLabel>
    </Pressable>
  );
}

const s = StyleSheet.create({
  capsule: {
    width: "100%",
    maxWidth: tokens.navigation.maxWidth,
    padding: tokens.navigation.padding,
    backgroundColor: colors.surfaceDark,
    borderWidth: tokens.border.thin,
    borderColor: colors.inverseBorder,
    borderRadius: tokens.radius.full,
    boxShadow: tokens.navigation.shadow,
    elevation: 6,
  },
  track: { flexDirection: "row", position: "relative" },
  item: {
    flex: 1,
    minHeight: tokens.navigation.itemHeight,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingBottom: tokens.spacing.xs,
    borderWidth: tokens.border.focus,
    borderColor: colors.transparent,
    borderRadius: tokens.radius.full,
  },
  label: { fontFamily: fonts.semibold },
  indicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: tokens.spacing.xs,
    borderRadius: tokens.radius.full,
    backgroundColor: colors.inverseSurface,
    borderWidth: tokens.border.thin,
    borderColor: colors.inverseBorder,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  accent: {
    width: 16,
    height: 2,
    borderRadius: tokens.radius.full,
    backgroundColor: colors.primary,
    marginBottom: tokens.spacing.xs,
  },
  hovered: { backgroundColor: colors.inverseSurface },
  focused: { borderColor: colors.primary },
});
