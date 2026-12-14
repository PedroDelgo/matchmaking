import { renderHook } from "@testing-library/react-native";
import { useAuth } from "../../src/features/auth/AuthProvider";
import { useDisplayIdentity } from "../../src/hooks/useDisplayIdentity";
import { useAppStore } from "../../src/store/useAppStore";

jest.mock("../../src/features/auth/AuthProvider", () => ({
  useAuth: jest.fn(),
}));
type Auth = ReturnType<typeof useAuth>;
beforeEach(() =>
  useAppStore.setState({
    profile: { id: "local-me", nickname: "Pedro local" },
  }),
);

test("account identity never borrows or changes the device nickname", async () => {
  const local = useAppStore.getState().profile;
  let auth = {
    session: { user: { id: "account-me", is_anonymous: false } },
    profile: { nickname: "Ana da conta" },
  } as Auth;
  jest.mocked(useAuth).mockImplementation(() => auth);
  const { result, rerender } = await renderHook(() => useDisplayIdentity());
  expect(result.current.name).toBe("Ana da conta");
  expect(result.current.scope).toBe("Conta conectada");
  auth = { ...auth, session: null, profile: null };
  await rerender(undefined);
  expect(result.current.name).toBe("Pedro local");
  expect(result.current.scope).toBe("Perfil deste dispositivo");
  expect(useAppStore.getState().profile).toBe(local);
});

test("account awaiting profile and anonymous account do not impersonate the device", async () => {
  let auth = {
    session: { user: { id: "account-me", is_anonymous: false } },
    profile: null,
  } as Auth;
  jest.mocked(useAuth).mockImplementation(() => auth);
  const { result, rerender } = await renderHook(() => useDisplayIdentity());
  expect(result.current.name).toBe("Sua conta");
  auth = {
    ...auth,
    session: { user: { id: "guest-me", is_anonymous: true } } as NonNullable<
      Auth["session"]
    >,
  };
  await rerender(undefined);
  expect(result.current.name).toBe("Convidado");
  expect(useAppStore.getState().profile.nickname).toBe("Pedro local");
});
