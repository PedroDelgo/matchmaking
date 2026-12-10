import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { router, usePathname } from "expo-router";
import { AppNavigation } from "../../src/components/Shell";
jest.unmock("../../src/components/Shell");

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(usePathname).mockReturnValue("/unmapped");
});

test.each([
  ["/", "Início"],
  ["/tournaments", "Torneios"],
  ["/tournament/create", "Torneios"],
  ["/tournament/cup/lobby", "Torneios"],
  ["/match/game", "Torneios"],
  ["/invite", "Torneios"],
  ["/invite/shared-token", "Torneios"],
  ["/profile", "Perfil"],
  ["/auth/sign-in", "Perfil"],
  ["/auth/reset-password", "Perfil"],
])("navegação identifica destino de %s", async (path, label) => {
  jest.mocked(usePathname).mockReturnValue(path);
  const ui = await render(<AppNavigation placement="bottom" />);
  for (const tab of ui.getAllByRole("tab"))
    expect(tab.props.accessibilityState.selected).toBe(
      tab.props.accessibilityLabel === label,
    );
});
test("três destinos navegam pelas rotas reais, sem ações decorativas", async () => {
  jest.mocked(usePathname).mockReturnValue("/unmapped");
  const ui = await render(<AppNavigation placement="header" />);
  for (const [name, href] of [
    ["Início", "/"],
    ["Torneios", "/tournaments"],
    ["Perfil", "/profile"],
  ]) {
    await fireEvent.press(ui.getByRole("tab", { name }));
    expect(router.navigate).toHaveBeenLastCalledWith(href);
  }
});

test.each(["header", "bottom"] as const)(
  "%s não seleciona uma aba para uma rota desconhecida",
  async (placement) => {
    const ui = await render(<AppNavigation placement={placement} />);
    expect(ui.getAllByRole("tab")).toHaveLength(3);
    for (const tab of ui.getAllByRole("tab"))
      expect(tab.props.accessibilityState.selected).toBe(false);
  },
);

test.each(["header", "bottom"] as const)(
  "%s evita navegação repetida na rota atual e mantém a saída do torneio",
  async (placement) => {
    jest.mocked(usePathname).mockReturnValue("/tournaments");
    const ui = await render(<AppNavigation placement={placement} />);
    const tournaments = ui.getByRole("tab", { name: "Torneios" });
    await fireEvent.press(tournaments);
    await fireEvent.press(tournaments);
    await fireEvent.press(tournaments);
    expect(router.navigate).not.toHaveBeenCalled();

    jest.mocked(usePathname).mockReturnValue("/tournament/cup/bracket");
    await ui.rerender(<AppNavigation placement={placement} />);
    expect(
      ui.getByRole("tab", { name: "Torneios" }).props.accessibilityState
        .selected,
    ).toBe(true);
    await fireEvent.press(ui.getByRole("tab", { name: "Torneios" }));
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith("/tournaments");
  },
);

test.each(["header", "bottom"] as const)(
  "%s segue mudanças de rota sem antecipar seleção ao pressionar",
  async (placement) => {
    jest.mocked(usePathname).mockReturnValue("/");
    const ui = await render(<AppNavigation placement={placement} />);
    await fireEvent.press(ui.getByRole("tab", { name: "Perfil" }));
    expect(router.navigate).toHaveBeenCalledWith("/profile");
    expect(
      ui.getByRole("tab", { name: "Início" }).props.accessibilityState.selected,
    ).toBe(true);
    expect(
      ui.getByRole("tab", { name: "Perfil" }).props.accessibilityState.selected,
    ).toBe(false);

    jest.mocked(usePathname).mockReturnValue("/profile");
    await ui.rerender(<AppNavigation placement={placement} />);
    expect(
      ui.getByRole("tab", { name: "Perfil" }).props.accessibilityState.selected,
    ).toBe(true);

    // A browser/native back event changes the route without pressing the bar.
    jest.mocked(usePathname).mockReturnValue("/");
    await ui.rerender(<AppNavigation placement={placement} />);
    expect(
      ui.getByRole("tab", { name: "Início" }).props.accessibilityState.selected,
    ).toBe(true);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  },
);
