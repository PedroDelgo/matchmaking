import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

export function useKeyboardVisible() {
  const [visible, setVisible] = useState(
    () => Platform.OS !== "web" && Keyboard.isVisible(),
  );
  useEffect(() => {
    if (Platform.OS === "web") {
      if (typeof document === "undefined") return;
      // Hide conservatively while editing, also with a hardware keyboard.
      // Focus is reliable on mobile web; viewport resize alone also means zoom
      // or browser chrome changes and cannot identify the virtual keyboard.
      const update = () => {
        const element = document.activeElement;
        setVisible(
          element instanceof HTMLElement &&
            (element.matches(
              "input:not([readonly]):not([disabled]), textarea:not([readonly]):not([disabled])",
            ) ||
              element.isContentEditable),
        );
      };
      document.addEventListener("focusin", update);
      document.addEventListener("focusout", update);
      update();
      return () => {
        document.removeEventListener("focusin", update);
        document.removeEventListener("focusout", update);
      };
    }
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}
