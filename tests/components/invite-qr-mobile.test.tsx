import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { InviteQr } from "../../src/components/InviteQr";
import { useReducedMotion } from "../../src/hooks/useReducedMotion";

jest.mock("../../src/hooks/useReducedMotion", () => ({
  useReducedMotion: jest.fn(() => false),
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

test.each([
  [true, "none"],
  [false, "fade"],
] as const)(
  "QR ampliado respeita movimento reduzido=%s e voltar fecha somente o modal",
  async (reduced, animationType) => {
    jest.mocked(useReducedMotion).mockReturnValue(reduced);
    const ui = await render(
      <InviteQr
        value={`https://example.test/invite#token=${"a".repeat(43)}`}
      />,
    );
    await act(() => jest.runOnlyPendingTimers());
    await fireEvent.press(ui.getByRole("button", { name: "Ampliar QR Code" }));
    const modal = ui.container.queryAll(
      (node) => node.type === "Modal" && node.props.visible,
    )[0];
    expect(modal).toBeTruthy();
    expect(modal.props.animationType).toBe(animationType);
    expect(ui.getByRole("button", { name: "Fechar QR Code" })).toBeTruthy();

    await act(() => modal.props.onRequestClose());
    expect(
      ui.container.queryAll(
        (node) => node.type === "Modal" && node.props.visible,
      ),
    ).toHaveLength(0);
    expect(ui.getByRole("button", { name: "Ampliar QR Code" })).toBeTruthy();
    expect(ui.getByTestId("invite-qr")).toBeTruthy();
    await ui.unmount();
  },
);
