import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import { cancelAnimation } from "react-native-reanimated";
import { ChampionScreen } from "../../src/screens/ChampionScreen";
import { useMotionPreference } from "../../src/hooks/useReducedMotion";
import { useAppStore } from "../../src/store/useAppStore";
import { recordResult } from "../../src/features/tournaments/engine/tournament";
import { tournamentFixture } from "../fixtures/tournaments";
import { championPresentationHistory } from "../../src/features/brand/presentationHistory";
import { PresentationReadyContext } from "../../src/features/brand/PresentationContext";

jest.mock("../../src/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
  useMotionPreference: jest.fn(() => ({ ready: true, reduced: false })),
}));

beforeEach(() => {
  championPresentationHistory.clear();
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  useAppStore.setState({
    tournaments: [tournamentFixture("completed")],
    profile: { id: "me", nickname: "Pedro" },
    hydrated: true,
    storageError: null,
  });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "completed" });
});

afterEach(() => jest.useRealTimers());

test("vitória revela campeão, troféu e final reais em uma sequência finita sem decidir resultados", async () => {
  const initial = useAppStore.getState().tournaments[0];
  const ui = await render(<ChampionScreen />);
  expect(ui.getByText("Resultado confirmado.")).toBeTruthy();
  expect(ui.queryByText("Campeão!")).toBeNull();
  expect(ui.queryByText("Vitórias")).toBeNull();
  expect(
    ui.getByRole("button", { name: "Compartilhar conquista" }),
  ).toBeEnabled();
  expect(
    ui.getByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeTruthy();

  await act(() => jest.advanceTimersByTime(600));
  expect(ui.getByText("Campeão!")).toBeTruthy();
  expect(ui.getAllByText("Ana").length).toBeGreaterThan(0);
  expect(ui.getByText("3 × 1")).toBeTruthy();
  expect(
    ui.queryByTestId("champion-trophy", { includeHiddenElements: true }),
  ).toBeNull();
  await act(() => jest.advanceTimersByTime(600));
  expect(
    ui.getByTestId("champion-trophy", { includeHiddenElements: true }),
  ).toBeTruthy();
  await act(() => jest.advanceTimersByTime(3600));
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(ui.queryByRole("button", { name: "Pular celebração" })).toBeNull();
  expect(ui.getByText("Vitórias")).toBeTruthy();
  expect(ui.getByText("vs. Bia")).toBeTruthy();
  expect(ui.getByText("vs. Caio")).toBeTruthy();
  expect(useAppStore.getState().tournaments[0]).toEqual(initial);
});

test("sair depois do início e revisitar o mesmo resultado mantém apresentação estática", async () => {
  const ui = await render(<ChampionScreen />);
  await act(() => jest.advanceTimersByTime(600));
  await ui.unmount();
  const revisit = await render(<ChampionScreen />);
  expect(revisit.getByText("Campeão!")).toBeTruthy();
  expect(revisit.getByText("3 × 1")).toBeTruthy();
  expect(
    revisit.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  await act(() => jest.advanceTimersByTime(5000));
  expect(
    revisit.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
});

test("intro encobrindo a rota não consome nem inicia a celebração", async () => {
  const frame = (ready: boolean) => (
    <PresentationReadyContext.Provider value={ready}>
      <ChampionScreen />
    </PresentationReadyContext.Provider>
  );
  const ui = await render(frame(false));
  await act(() => jest.advanceTimersByTime(5000));
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(championPresentationHistory.read("local")).toEqual([]);
  await ui.rerender(frame(true));
  expect(
    ui.getByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(championPresentationHistory.read("local")).toHaveLength(1);
  await act(() => jest.advanceTimersByTime(600));
  expect(ui.getByText("Campeão!")).toBeTruthy();
});

test("rotas montadas antes da intro consultam o histórico atual e celebram uma única vez", async () => {
  const frame = (ready: boolean) => (
    <PresentationReadyContext.Provider value={ready}>
      <ChampionScreen />
      <ChampionScreen />
    </PresentationReadyContext.Provider>
  );
  const ui = await render(frame(false));
  expect(championPresentationHistory.read("local")).toEqual([]);
  await ui.rerender(frame(true));
  expect(
    ui.getAllByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toHaveLength(1);
  expect(championPresentationHistory.read("local")).toHaveLength(1);
  await act(() => jest.advanceTimersByTime(4800));
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(ui.getAllByText("Campeão!")).toHaveLength(2);
});

test("redução durante a sequência encerra partículas e revela tudo; rerender não repete", async () => {
  const ui = await render(<ChampionScreen />);
  expect(ui.queryByRole("button", { name: "Pular celebração" })).toBeNull();
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: true });
  await ui.rerender(<ChampionScreen />);
  await act(() => jest.advanceTimersByTime(0));
  expect(ui.getByText("Campeão!")).toBeTruthy();
  expect(ui.getByText("3 × 1")).toBeTruthy();
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(jest.mocked(cancelAnimation).mock.calls.length).toBeGreaterThanOrEqual(
    48,
  );
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  await ui.rerender(<ChampionScreen />);
  await act(() => jest.advanceTimersByTime(10000));
  expect(ui.queryByRole("button", { name: "Pular celebração" })).toBeNull();
  expect(ui.getByText("Campeão!")).toBeTruthy();
});

test("resultado corrigido substitui campeão e placar sem reaproveitar a revelação antiga", async () => {
  const ui = await render(<ChampionScreen />);
  await act(() => jest.advanceTimersByTime(4800));
  const cup = useAppStore.getState().tournaments[0];
  const final = cup.matches.find((match) => match.nextMatchId === null)!;
  const corrected = recordResult(cup, final.id, 1, 5);
  await act(() => useAppStore.setState({ tournaments: [corrected] }));
  expect(
    ui.getByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(ui.queryByText("3 × 1")).toBeNull();
  await act(() => jest.advanceTimersByTime(600));
  expect(ui.getByText("1 × 5")).toBeTruthy();
  const winner = corrected.participants.find(
    (participant) => participant.id === corrected.championId,
  )!;
  expect(ui.getAllByText(winner.displayName).length).toBeGreaterThanOrEqual(2);
  expect(useAppStore.getState().tournaments[0]).toEqual(corrected);
});

test("preferência reduzida exibe resultado e ações imediatamente sem partículas; desempate usa campeão real", async () => {
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: true });
  const cup = useAppStore.getState().tournaments[0];
  const final = cup.matches.find((match) => match.nextMatchId === null)!;
  const tied = recordResult(cup, final.id, 3, 3, final.participant2Id!);
  useAppStore.setState({ tournaments: [tied] });
  const ui = await render(<ChampionScreen />);
  const winner = tied.participants.find(
    (participant) => participant.id === tied.championId,
  )!;
  expect(
    ui.getByText(`Desempate vencido por ${winner.displayName}.`),
  ).toBeTruthy();
  expect(ui.getByText("3 × 3")).toBeTruthy();
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(ui.queryByRole("button", { name: "Pular celebração" })).toBeNull();
  await fireEvent.press(
    ui.getByRole("button", { name: "Ver todos os resultados" }),
  );
  expect(router.dismissTo).toHaveBeenCalledWith(
    "/tournament/completed/bracket",
  );
});

test("espera a preferência e cancela timers/animações ao desmontar sem modificar a final", async () => {
  const schedule = jest.spyOn(globalThis, "setTimeout"),
    clear = jest.spyOn(globalThis, "clearTimeout");
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: false, reduced: true });
  const initial = useAppStore.getState().tournaments[0];
  const ui = await render(<ChampionScreen />);
  expect(
    ui.queryByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeNull();
  expect(
    ui.getByRole("button", { name: "Ver todos os resultados" }),
  ).toBeEnabled();
  await act(() => jest.advanceTimersByTime(5000));
  jest
    .mocked(useMotionPreference)
    .mockReturnValue({ ready: true, reduced: false });
  await ui.rerender(<ChampionScreen />);
  expect(
    ui.getByTestId("champion-confetti", { includeHiddenElements: true }),
  ).toBeTruthy();
  const scheduledPhase = schedule.mock.calls.findLastIndex(
    (call) => call[1] === 600,
  );
  const phaseTimer = schedule.mock.results[scheduledPhase].value;
  await ui.unmount();
  expect(clear).toHaveBeenCalledWith(phaseTimer);
  await act(() => jest.advanceTimersByTime(10000));
  expect(jest.mocked(cancelAnimation).mock.calls.length).toBeGreaterThanOrEqual(
    48,
  );
  expect(useAppStore.getState().tournaments[0]).toEqual(initial);
  schedule.mockRestore();
  clear.mockRestore();
});
