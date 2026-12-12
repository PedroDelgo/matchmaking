import { createPresentationHistory } from "../src/features/brand/presentationHistory";

test("a sessão persiste a assinatura por identidade, preservando contas e APIs separadas", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const first = createPresentationHistory(() => storage);
  first.remember("api|A", "final-3-1");
  const reloaded = createPresentationHistory(() => storage);
  expect(reloaded.read("api|A")).toEqual(["final-3-1"]);
  expect(reloaded.read("api|B")).toEqual([]);
  expect(reloaded.read("other-api|A")).toEqual([]);
  reloaded.remember("api|A", "final-1-5");
  reloaded.remember("api|A", "final-1-5");
  expect(reloaded.read("api|A")).toEqual(["final-3-1", "final-1-5"]);
});

test("histórico tem limite de 32 e storage bloqueado mantém proteção em memória", () => {
  const history = createPresentationHistory(() => {
    throw new Error("blocked");
  });
  for (let index = 0; index < 34; index++)
    history.remember("local", String(index));
  expect(history.read("local")).toHaveLength(32);
  expect(history.read("local")[0]).toBe("2");
  const copy = history.read("local");
  copy.length = 0;
  expect(history.read("local")).toHaveLength(32);
});

test("dados de storage inválidos não quebram a tela nem viram marcadores", () => {
  for (const value of ["broken", "{}", "null", '[null,3,"valid"]']) {
    const history = createPresentationHistory(() => ({
      getItem: () => value,
      setItem: () => {},
    }));
    expect(history.read("local")).toEqual(
      value.includes("valid") ? ["valid"] : [],
    );
  }
});
