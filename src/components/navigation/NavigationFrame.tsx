import React, {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useResponsiveLayout } from "../../hooks/useResponsiveLayout";
import { useKeyboardVisible } from "../../hooks/useKeyboardVisible";
import { tokens } from "../../theme/tokens";
import { FloatingNavigation } from "./FloatingNavigation";

const BottomClearance = createContext(0);
export const useNavigationClearance = () => useContext(BottomClearance);

// The host survives Stack transitions. It owns no screen or tournament state.
export function NavigationFrame({ children }: { children: ReactNode }) {
  const { desktop } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const geometry = tokens.navigation;
  const [height, setHeight] = useState<number>(geometry.height);
  const bottom = insets.bottom + geometry.bottomGap;
  const clearance = desktop ? 0 : height + bottom + geometry.contentGap;
  return (
    <BottomClearance.Provider value={clearance}>
      <View style={s.frame}>
        {children}
        {!desktop && !keyboardVisible && (
          <View
            pointerEvents="box-none"
            testID="floating-navigation-host"
            onLayout={(event) => {
              const measured = event.nativeEvent.layout.height;
              if (measured > 0) setHeight(measured);
            }}
            style={[
              s.host,
              {
                bottom,
                left: insets.left + geometry.sideGap,
                right: insets.right + geometry.sideGap,
              },
            ]}
          >
            <FloatingNavigation />
          </View>
        )}
      </View>
    </BottomClearance.Provider>
  );
}
const s = StyleSheet.create({
  frame: { flex: 1 },
  host: { position: "absolute", alignItems: "center", zIndex: 10 },
});
