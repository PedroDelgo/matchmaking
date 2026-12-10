import React, { useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type KeyboardEventName,
} from "react-native";
import { act, fireEvent, render } from "@testing-library/react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useResponsiveLayout } from "../../src/hooks/useResponsiveLayout";
import {
  NavigationFrame,
  useNavigationClearance,
} from "../../src/components/navigation/NavigationFrame";

jest.mock("../../src/hooks/useResponsiveLayout", () => ({
  useResponsiveLayout: jest.fn(() => ({ desktop: false })),
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: jest.fn(() => ({ top: 0, right: 0, bottom: 0, left: 0 })),
}));

function ContentProbe() {
  const clearance = useNavigationClearance();
  const [count, setCount] = useState(0);
  return (
    <>
      <Text testID="clearance">{String(clearance)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Incrementar conteúdo"
        onPress={() => setCount((value) => value + 1)}
      >
        <Text>Conteúdo preservado: {count}</Text>
      </Pressable>
    </>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, "OS", "ios");
  jest.spyOn(Keyboard, "isVisible").mockReturnValue(false);
  jest.mocked(useResponsiveLayout).mockReturnValue({
    width: 390,
    compact: true,
    desktop: false,
    tablet: false,
    columns: 1,
    padding: 16,
  });
  jest.mocked(useSafeAreaInsets).mockReturnValue({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });
});

afterEach(() => jest.restoreAllMocks());

test("a safe area desloca a cápsula e reserva o espaço inferior uma única vez", async () => {
  const ui = await render(
    <NavigationFrame>
      <ContentProbe />
    </NavigationFrame>,
  );
  const initial = StyleSheet.flatten(
    ui.getByTestId("floating-navigation-host").props.style,
  );
  const initialClearance = Number(ui.getByTestId("clearance").props.children);

  jest.mocked(useSafeAreaInsets).mockReturnValue({
    top: 24,
    right: 7,
    bottom: 34,
    left: 11,
  });
  await ui.rerender(
    <NavigationFrame>
      <ContentProbe />
    </NavigationFrame>,
  );
  const inset = StyleSheet.flatten(
    ui.getByTestId("floating-navigation-host").props.style,
  );
  expect(inset.position).toBe("absolute");
  expect(inset.bottom - initial.bottom).toBe(34);
  expect(inset.left - initial.left).toBe(11);
  expect(inset.right - initial.right).toBe(7);
  expect(Number(ui.getByTestId("clearance").props.children)).toBe(
    initialClearance + 34,
  );
  expect(initial.bottom).toBeGreaterThan(0);
  expect(initial.left).toBeGreaterThan(0);
  expect(initial.right).toBeGreaterThan(0);
  expect(ui.getAllByRole("tab")).toHaveLength(3);
});

test("desktop preserva o conteúdo sem cápsula nem espaço inferior móvel", async () => {
  jest.mocked(useResponsiveLayout).mockReturnValue({
    width: 1440,
    compact: false,
    desktop: true,
    tablet: true,
    columns: 2,
    padding: 40,
  });
  const ui = await render(
    <NavigationFrame>
      <ContentProbe />
    </NavigationFrame>,
  );
  expect(ui.queryByTestId("floating-navigation-host")).toBeNull();
  expect(ui.queryByTestId("floating-navigation")).toBeNull();
  expect(ui.getByTestId("clearance").props.children).toBe("0");
  await fireEvent.press(ui.getByRole("button", { name: "Incrementar conteúdo" }));
  expect(ui.getByText("Conteúdo preservado: 1")).toBeTruthy();
});

test("a reserva acompanha a altura real da cápsula sem reiniciar o conteúdo", async () => {
  const ui = await render(
    <NavigationFrame>
      <ContentProbe />
    </NavigationFrame>,
  );
  const initialClearance = Number(ui.getByTestId("clearance").props.children);
  await fireEvent.press(ui.getByRole("button", { name: "Incrementar conteúdo" }));
  const layout = async (height: number) => {
    await fireEvent(ui.getByTestId("floating-navigation-host"), "layout", {
      nativeEvent: { layout: { x: 16, y: 650, width: 358, height } },
    });
  };

  // Large accessibility text can expand the capsule above its nominal 74 px.
  await layout(104);
  expect(Number(ui.getByTestId("clearance").props.children)).toBe(
    initialClearance + 30,
  );
  expect(ui.getByText("Conteúdo preservado: 1")).toBeTruthy();

  // A transient zero measurement must not remove the reserved space.
  await layout(0);
  expect(Number(ui.getByTestId("clearance").props.children)).toBe(
    initialClearance + 30,
  );
  await layout(74);
  expect(Number(ui.getByTestId("clearance").props.children)).toBe(
    initialClearance,
  );
  expect(ui.getByText("Conteúdo preservado: 1")).toBeTruthy();
});

test.each([
  ["ios", "keyboardWillShow", "keyboardWillHide"],
  ["android", "keyboardDidShow", "keyboardDidHide"],
] as const)(
  "%s oculta a cápsula com teclado sem remontar conteúdo ou mudar sua reserva",
  async (platform, show, hide) => {
    jest.replaceProperty(Platform, "OS", platform);
    const listeners = new Map<KeyboardEventName, () => void>();
    const remove = jest.fn();
    jest.spyOn(Keyboard, "addListener").mockImplementation((event, callback) => {
      listeners.set(event, callback as () => void);
      return { remove };
    });
    const ui = await render(
      <NavigationFrame>
        <ContentProbe />
      </NavigationFrame>,
    );
    const clearance = ui.getByTestId("clearance").props.children;
    await fireEvent.press(
      ui.getByRole("button", { name: "Incrementar conteúdo" }),
    );
    await act(() => listeners.get(show)!());
    expect(ui.queryByTestId("floating-navigation-host")).toBeNull();
    expect(ui.getByText("Conteúdo preservado: 1")).toBeTruthy();
    expect(ui.getByTestId("clearance").props.children).toBe(clearance);

    await act(() => listeners.get(hide)!());
    expect(ui.getByTestId("floating-navigation-host")).toBeTruthy();
    expect(ui.getByText("Conteúdo preservado: 1")).toBeTruthy();
    expect(ui.getByTestId("clearance").props.children).toBe(clearance);
    await ui.unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  },
);
