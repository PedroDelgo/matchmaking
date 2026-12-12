import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Image,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useCompetitionSequence } from "../hooks/useCompetitionSequence";
import { useMotionPreference } from "../hooks/useReducedMotion";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { brandSequence, motion } from "../theme/motion";
import { colors, tokens } from "../theme/tokens";
import { useBrandFonts } from "../theme/FontContext";
import { brandIntroSession } from "../features/brand/session";
import { PresentationReadyContext } from "../features/brand/PresentationContext";
import { Text } from "./ui";

function BrandWord({
  word,
  reverse,
  phase,
  reduced,
}: {
  word: string;
  reverse?: boolean;
  phase: string;
  reduced: boolean;
}) {
  const { width } = useWindowDimensions();
  const brandFonts = useBrandFonts();
  const arrived = !["idle", "anticipation"].includes(phase);
  const revealed = ["logo", "exit", "completed"].includes(phase);
  const position = useMotionProgress({
    value: arrived ? 1 : 0,
    duration: motion.brand.approach,
    reduced,
    easing: motion.easing.standard,
  });
  const opacity = useMotionProgress({
    from: 1,
    value: revealed ? 0 : 1,
    duration: motion.duration.selection,
    reduced,
  });
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [
      { translateX: (1 - position.get()) * width * (reverse ? 1 : -1) },
    ],
  }));
  return (
    <Animated.View style={style}>
      <Text
        testID={reverse ? "intro-making" : "intro-match"}
        variant="display"
        color={colors.white}
        style={{
          fontSize: Math.min(160, width * (brandFonts ? 0.27 : 0.19)),
          lineHeight: Math.min(168, width * 0.29),
          textAlign: "center",
        }}
      >
        {word}
      </Text>
    </Animated.View>
  );
}

export function BrandIntro({
  reduced,
  ready,
  exitEnabled = true,
  onComplete,
}: {
  reduced: boolean;
  ready: boolean;
  exitEnabled?: boolean;
  onComplete: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const { phase } = useCompetitionSequence({
    runKey: "brand-session",
    steps: brandSequence,
    reduced,
    ready,
    onComplete,
  });
  const logoVisible = ["logo", "exit", "completed"].includes(phase);
  const impact = phase === "impact";
  const logo = useMotionProgress({
    value: logoVisible ? 1 : 0,
    duration: motion.brand.impact,
    reduced,
  });
  const panel = useMotionProgress({
    value: logoVisible ? 0 : 1,
    from: 1,
    duration: motion.brand.impact,
    reduced,
  });
  const compression = useMotionProgress({
    value: impact ? 0.965 : 1,
    from: 1,
    duration: motion.duration.micro,
    reduced,
  });
  const exit = useMotionProgress({
    value: phase === "exit" && exitEnabled ? 0 : 1,
    from: 1,
    duration: motion.brand.exit,
    reduced,
  });
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.get(),
    transform: [{ scale: 0.94 + logo.get() * 0.06 }],
  }));
  const panelStyle = useAnimatedStyle(() => ({ opacity: panel.get() }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: panel.get(),
    transform: [{ scale: compression.get() }],
  }));
  const exitStyle = useAnimatedStyle(() => ({ opacity: exit.get() }));
  return (
    <Animated.View
      testID="brand-intro"
      accessibilityValue={{ text: phase }}
      aria-valuetext={phase}
      accessibilityRole="progressbar"
      accessibilityLabel="Matchmaking. A disputa começa."
      style={[s.overlay, exitStyle]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, panelStyle]}
      >
        <View
          testID="intro-orange-surface"
          style={{
            position: "absolute",
            top: -40,
            left: -40,
            width: width + 80,
            height: height / 2 + 40,
            backgroundColor: colors.primary,
            transform: [{ skewY: "-7deg" }],
          }}
        />
        <View
          style={[s.speed, { top: "20%", left: -20, width: width * 0.4 }]}
        />
        <View
          style={[s.speed, { bottom: "20%", right: -20, width: width * 0.35 }]}
        />
      </Animated.View>
      <Animated.View
        style={[s.words, wordStyle]}
        accessibilityElementsHidden={logoVisible}
        importantForAccessibility={logoVisible ? "no-hide-descendants" : "auto"}
        aria-hidden={logoVisible}
      >
        <View
          style={{ paddingBottom: Math.max(22, Math.min(48, width * 0.04)) }}
        >
          <BrandWord word="MATCH" phase={phase} reduced={reduced} />
        </View>
        <View style={{ paddingTop: Math.max(22, Math.min(48, width * 0.04)) }}>
          <BrandWord word="MAKING" reverse phase={phase} reduced={reduced} />
        </View>
      </Animated.View>
      <Animated.View
        testID="intro-official-brand"
        pointerEvents="none"
        style={[s.logo, logoStyle]}
      >
        <Image
          source={require("../../assets/brand/logo.png")}
          resizeMode="contain"
          accessibilityLabel="Matchmaking, logo oficial"
          style={{
            width: Math.min(560, width - 48),
            height: Math.min(190, (width - 48) / 2.9),
          }}
        />
        <Text
          variant="label"
          color={colors.inverseMuted}
          style={{ marginTop: 24, textAlign: "center" }}
        >
          FEITO PARA A DISPUTA.
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Routes/providers prepare underneath; this component never navigates. */
export function BrandExperience({
  children,
  applicationReady,
}: {
  children: ReactNode;
  applicationReady: boolean;
}) {
  const preference = useMotionPreference();
  const [present, setPresent] = useState(true);
  const [decided, setDecided] = useState(false);
  const [finished, setFinished] = useState(false);
  const [preferenceFallback, setPreferenceFallback] = useState(false);
  const claimed = useRef(false);
  const underlay = useRef<React.ComponentRef<typeof View>>(null);
  const visible = present && (!finished || !applicationReady);
  useEffect(() => {
    if (preference.ready || !present) return;
    const timeout = setTimeout(() => setPreferenceFallback(true), 1500);
    return () => clearTimeout(timeout);
  }, [preference.ready, present]);
  useEffect(() => {
    if (claimed.current) return;
    claimed.current = true;
    setPresent(brandIntroSession.claim());
    setDecided(true);
  }, []);
  useEffect(() => {
    if (Platform.OS === "web" && underlay.current) {
      (underlay.current as unknown as HTMLElement).inert = visible;
    }
  }, [visible]);
  const complete = useCallback(() => setFinished(true), []);
  return (
    <View style={s.frame}>
      <View
        ref={underlay}
        style={s.frame}
        pointerEvents={visible ? "none" : "auto"}
        accessibilityElementsHidden={visible}
        importantForAccessibility={visible ? "no-hide-descendants" : "auto"}
        aria-hidden={visible}
      >
        <PresentationReadyContext.Provider value={!visible}>
          {children}
        </PresentationReadyContext.Provider>
      </View>
      {visible && (
        <BrandIntro
          reduced={preference.reduced}
          ready={decided && (preference.ready || preferenceFallback)}
          exitEnabled={applicationReady}
          onComplete={complete}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { flex: 1 },
  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: "#000000",
    justifyContent: "center",
    overflow: "hidden",
  },
  words: { width: "100%", alignSelf: "center" },
  logo: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  speed: {
    position: "absolute",
    height: tokens.border.emphasis,
    backgroundColor: colors.white,
    opacity: 0.35,
    transform: [{ skewY: "-7deg" }],
  },
});
