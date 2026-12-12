import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { useFocusEffect } from "expo-router";
import { useConfirmedMatchMotion } from "../../src/hooks/useConfirmedMatchMotion";
import { useMotionPreference } from "../../src/hooks/useReducedMotion";
import { motion } from "../../src/theme/motion";

jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));
jest.mock("../../src/hooks/useReducedMotion", () => ({
  useMotionPreference: jest.fn(),
}));
let blur: () => void, focus: () => void;
beforeEach(() => {
  jest.useFakeTimers();
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  jest.mocked(useFocusEffect).mockImplementation((callback) => {
    React.useEffect(() => {
      focus = () => {
        blur = callback() ?? (() => {});
      };
      focus();
      return () => blur();
    }, [callback]);
  });
});
afterEach(() => jest.useRealTimers());
const observe = (initial: string | null = null) =>
  renderHook(
    ({
      fingerprint,
      visible,
    }: {
      fingerprint: string | null;
      visible: boolean;
    }) => useConfirmedMatchMotion(fingerprint, visible),
    { initialProps: { fingerprint: initial, visible: true } },
  );

test("resultado existente é estático; confirmação nova progride uma vez e replay idêntico não reinicia", async () => {
  const existing = await observe("old");
  expect(existing.result.current.phase).toBe("idle");
  await existing.unmount();
  const ui = await observe();
  await ui.rerender({ fingerprint: "new", visible: true });
  expect(ui.result.current.phase).toBe("winner");
  await act(() => jest.advanceTimersByTime(motion.feedback.winner));
  expect(ui.result.current.phase).toBe("advancing");
  await act(() => jest.advanceTimersByTime(motion.feedback.progression));
  expect(ui.result.current.phase).toBe("completed");
  await ui.rerender({ fingerprint: "new", visible: true });
  expect(ui.result.current.phase).toBe("completed");
  await ui.rerender({ fingerprint: "corrected", visible: true });
  expect(ui.result.current.phase).toBe("winner");
  await ui.rerender({ fingerprint: "new", visible: true });
  expect(ui.result.current.phase).toBe("winner");
});

test("preview suprime sucesso; confirmação liberada inicia e invalidação remove a sequência", async () => {
  const ui = await observe();
  await ui.rerender({
    fingerprint: "confirmed-before-preview-clears",
    visible: false,
  });
  await act(() => jest.advanceTimersByTime(2000));
  expect(ui.result.current.phase).toBe("idle");
  await ui.rerender({
    fingerprint: "confirmed-before-preview-clears",
    visible: true,
  });
  expect(ui.result.current.phase).toBe("winner");
  await ui.rerender({ fingerprint: null, visible: true });
  await act(() => jest.advanceTimersByTime(2000));
  expect(ui.result.current.phase).toBe("idle");
});

test("blur cancela; resultado recebido fora de foco vira baseline estática no retorno", async () => {
  const ui = await observe();
  await ui.rerender({ fingerprint: "first", visible: true });
  await act(() => blur());
  await ui.rerender({ fingerprint: "while-away", visible: true });
  await act(() => focus());
  await act(() => jest.advanceTimersByTime(2000));
  expect(ui.result.current.phase).toBe("idle");
  await ui.rerender({ fingerprint: "new-after-return", visible: true });
  expect(ui.result.current.phase).toBe("winner");
  await ui.unmount();
  await act(() => jest.advanceTimersByTime(2000));
});

test("preferência desconhecida aguarda e reduced motion encerra sem reiniciar", async () => {
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: false, reduced: true });
  const ui = await observe();
  await ui.rerender({ fingerprint: "new", visible: true });
  await act(() => jest.advanceTimersByTime(2000));
  expect(ui.result.current.phase).toBe("idle");
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: true });
  await ui.rerender({ fingerprint: "new", visible: true });
  await act(() => jest.advanceTimersByTime(0));
  expect(ui.result.current.phase).toBe("completed");
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  await ui.rerender({ fingerprint: "new", visible: true });
  expect(ui.result.current.phase).toBe("completed");
});
