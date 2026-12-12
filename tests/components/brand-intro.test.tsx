import React from "react";
import { StyleSheet, Text as NativeText } from "react-native";
import { act, render } from "@testing-library/react-native";
import { router } from "expo-router";
import { BrandExperience, BrandIntro } from "../../src/components/BrandIntro";
import {
  brandIntroSession,
  createPresentationSession,
} from "../../src/features/brand/session";
import { useMotionPreference } from "../../src/hooks/useReducedMotion";

jest.mock("../../src/hooks/useReducedMotion", () => ({
  useMotionPreference: jest.fn(() => ({ ready: true, reduced: false })),
  useReducedMotion: jest.fn(() => false),
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  jest.spyOn(brandIntroSession, "claim").mockReturnValue(true);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("as duas palavras permanecem brancas; timeline finita revela a marca sem ações de pular", async () => {
  const done = jest.fn();
  const ui = await render(
    <BrandIntro ready reduced={false} onComplete={done} />,
  );
  for (const id of ["intro-match", "intro-making"])
    expect(StyleSheet.flatten(ui.getByTestId(id).props.style).color).toBe(
      "#FFFFFF",
    );
  expect(ui.queryAllByRole("button")).toHaveLength(0);
  await act(() => jest.advanceTimersByTime(2999));
  expect(done).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTime(1));
  expect(done).toHaveBeenCalledTimes(1);
  await ui.rerender(<BrandIntro ready reduced={false} onComplete={done} />);
  await act(() => jest.advanceTimersByTime(10000));
  expect(done).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.navigate).not.toHaveBeenCalled();
});

test("a interface prepara por baixo e só é liberada quando estiver pronta, sem remontagem", async () => {
  const mounted = jest.fn(),
    unmounted = jest.fn();
  function Content() {
    React.useEffect(() => {
      mounted();
      return unmounted;
    }, []);
    return <NativeText>Destino do convite original</NativeText>;
  }
  const ui = await render(
    <BrandExperience applicationReady={false}>
      <Content />
    </BrandExperience>,
  );
  expect(mounted).toHaveBeenCalledTimes(1);
  await act(() => jest.advanceTimersByTime(3000));
  expect(ui.getByTestId("brand-intro")).toBeTruthy();
  await ui.rerender(
    <BrandExperience applicationReady>
      <Content />
    </BrandExperience>,
  );
  expect(ui.queryByTestId("brand-intro")).toBeNull();
  expect(ui.getByText("Destino do convite original")).toBeTruthy();
  expect(mounted).toHaveBeenCalledTimes(1);
  expect(unmounted).not.toHaveBeenCalled();
});

test("movimento reduzido conclui imediatamente; sessão já apresentada não reproduz", async () => {
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: true });
  const ui = await render(
    <BrandExperience applicationReady>
      <NativeText>Home</NativeText>
    </BrandExperience>,
  );
  await act(() => jest.advanceTimersByTime(0));
  expect(ui.queryByTestId("brand-intro")).toBeNull();
  await ui.unmount();
  jest.mocked(brandIntroSession.claim).mockReturnValue(false);
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  const next = await render(
    <BrandExperience applicationReady>
      <NativeText>Perfil</NativeText>
    </BrandExperience>,
  );
  expect(next.queryByTestId("brand-intro")).toBeNull();
});

test("preferência indisponível tem fallback conservador; desmontagem não conclui tarde", async () => {
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: false, reduced: true });
  const ui = await render(
    <BrandExperience applicationReady>
      <NativeText>Home</NativeText>
    </BrandExperience>,
  );
  await act(() => jest.advanceTimersByTime(1500));
  await act(() => jest.advanceTimersByTime(0));
  expect(ui.queryByTestId("brand-intro")).toBeNull();
  const done = jest.fn();
  const intro = await render(
    <BrandIntro ready reduced={false} onComplete={done} />,
  );
  await intro.unmount();
  await act(() => jest.advanceTimersByTime(10000));
  expect(done).not.toHaveBeenCalled();
});

test("sessão é reclamada no início, persiste na recarga e tolera storage bloqueado", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const first = createPresentationSession("intro", () => storage);
  expect(first.claim()).toBe(true);
  expect(first.claim()).toBe(false);
  expect(createPresentationSession("intro", () => storage).claim()).toBe(false);
  const unavailable = createPresentationSession("intro", () => {
    throw new Error("Storage blocked");
  });
  expect(unavailable.claim()).toBe(true);
  expect(unavailable.claim()).toBe(false);
});
