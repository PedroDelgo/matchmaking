import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useMotionPreference } from "../hooks/useReducedMotion";
import { brandIntroSession } from "../features/brand/session";
import { PresentationReadyContext } from "../features/brand/PresentationContext";
import { CinematicIntro as BrandIntro } from "./CinematicIntro";

export { CinematicIntro as BrandIntro } from "./CinematicIntro";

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
  // The visual layer bounds preparation failures before releasing the real UI.
  const visible = present && !finished;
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

const s = StyleSheet.create({ frame: { flex: 1, backgroundColor: "#000000" } });
