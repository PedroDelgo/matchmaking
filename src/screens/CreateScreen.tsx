import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, BackHandler, Keyboard, Platform } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Shell } from "../components/Shell";
import {
  Text,
  Button,
  Panel,
  Field,
  Icon,
  Progress,
  Notice,
  ConfirmDialog,
} from "../components/ui";
import { Motion } from "../components/Motion";
import { SelectionCard } from "../components/SelectionCard";
import { useAppStore } from "../store/useAppStore";
import { modalityIcon } from "../components/tournament";
import { colors, fonts } from "../theme/tokens";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import { useRemoteTournaments } from "../features/tournaments/remote/RemoteProvider";
import { useAuth } from "../features/auth/AuthProvider";

import { localStorageAdapter } from "../store/storage";

export function CreateScreen() {
  const { client, leagueVersion, status } = useRemoteTournaments(),
    auth = useAuth();
  const [preferred, setDestination] = useState("local"),
    [pendingCreation, setPendingCreation] = useState(false),
    submitting = useRef(false);
  useEffect(() => {
    let active = true;
    if (client)
      void client
        .hasPendingCreation()
        .then((value) => {
          if (active) setPendingCreation(value);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [client]);
  useEffect(() => {
    let active = true;
    void Promise.resolve(
      localStorageAdapter.getItem("matchmaking-create-destination-v1"),
    )
      .then((value) => {
        if (active && value === "cloud") setDestination("cloud");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [error, setError] = useState("");
  const choose = (value: string) => {
    setError("");
    setDestination(value);
    void Promise.resolve(
      localStorageAdapter.setItem("matchmaking-create-destination-v1", value),
    ).catch(() =>
      setError(
        "Não foi possível guardar sua escolha. O rascunho continua disponível.",
      ),
    );
  };
  const draft = useAppStore((s) => s.draft),
    update = useAppStore((s) => s.updateDraft),
    create = useAppStore((s) => s.create),
    reset = useAppStore((s) => s.resetDraft);
  const cup = draft.format === "cup",
    league = draft.format === "league",
    available =
      leagueVersion === 2 &&
      status === "success" &&
      !!auth.session &&
      !auth.session.user.is_anonymous,
    destination = cup ? "local" : preferred;
  const rounds = cup
      ? 3 + Math.log2(draft.capacity / 2)
      : league
        ? draft.capacity - 1
        : Math.log2(draft.capacity),
    games = cup
      ? draft.capacity * 2 - 1
      : league
        ? (draft.capacity * rounds) / 2
        : draft.capacity - 1;
  const [discard, setDiscard] = useState(false),
    [busy, setBusy] = useState(false);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const { desktop: wide, compact } = useResponsiveLayout();
  const stepTop = useRef<React.ComponentRef<typeof View>>(null);
  const formatStep = draft.step === 1;
  useEffect(() => {
    const node = stepTop.current;
    if (
      Platform.OS === "web" &&
      node &&
      "scrollIntoView" in node &&
      typeof node.scrollIntoView === "function"
    )
      node.scrollIntoView({ block: "start" });
  }, [draft.step]);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          const step = useAppStore.getState().draft.step;
          if (step === 0) return false;
          setDirection("backward");
          update({ step: step - 1 });
          setError("");
          return true;
        },
      );
      return () => subscription.remove();
    }, [update, setError]),
  );
  const validate = () => {
    if (!draft.name.trim()) return "Dê um nome ao campeonato.";
    if (draft.modality === "Outro" && !draft.customModality.trim())
      return "Digite a modalidade da disputa.";
    return "";
  };
  const next = () => {
    const e = validate();
    setError(e);
    if (!e) {
      Keyboard.dismiss();
      setDirection("forward");
      update({ step: Math.min(2, draft.step + 1) });
    }
  };
  const cloudBlock =
    league && !available
      ? "Esta conta ainda não pode salvar ligas. Continue neste dispositivo ou atualize a lista."
      : auth.session?.user.is_anonymous
        ? "Você está como convidado. Para criar na nuvem é preciso uma conta recuperável. Você pode criar neste dispositivo sem sair."
        : !auth.session
          ? "Entre para criar na sua conta. O rascunho fica neste dispositivo."
          : !client
            ? "Campeonatos na nuvem indisponíveis nesta versão. O rascunho continua neste dispositivo."
            : null;
  const submit = async () => {
    if (submitting.current) return;
    const e = validate();
    if (e) {
      setError(e);
      setDirection("backward");
      update({ step: 0 });
      return;
    }
    if (destination === "cloud" && cloudBlock) {
      setError(cloudBlock);
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      if (destination === "cloud") {
        const result = await client!.create({
          name: draft.name,
          modality:
            draft.modality === "Outro" ? draft.customModality : draft.modality,
          capacity: draft.capacity,
          ...(league ? { format: "league" as const } : {}),
        });
        reset();
        router.replace(
          `/tournament/${result.tournamentId}/lobby?created=1&source=cloud`,
        );
      } else {
        const id = create();
        router.replace(`/tournament/${id}/lobby?created=1`);
      }
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      if (client)
        void client
          .hasPendingCreation()
          .then(setPendingCreation)
          .catch(() => {});
    } finally {
      submitting.current = false;
    }
  };
  return (
    <Shell storageLabel="Rascunho neste dispositivo">
      <View
        ref={stepTop}
        style={{ maxWidth: 920, width: "100%", alignSelf: "center" }}
      >
        <Button
          label="Voltar"
          icon="arrow-back"
          variant="ghost"
          style={{ alignSelf: "flex-start", marginBottom: formatStep ? 4 : 16 }}
          onPress={() => {
            if (draft.step > 0) {
              Keyboard.dismiss();
              setDirection("backward");
              update({ step: draft.step - 1 });
            } else router.navigate("/tournaments");
          }}
        />
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: formatStep ? 8 : 24,
          }}
        >
          <Text variant="label" color={colors.primaryDark}>
            NOVO CAMPEONATO
          </Text>
          <Text variant="caption" color={colors.muted}>
            Etapa {draft.step + 1} de 3
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: 12,
            marginBottom: formatStep ? 12 : 32,
          }}
        >
          {["Identidade", "Formato", "Revisão"].map((step, i) => (
            <View key={step} style={{ flex: 1, gap: 9 }}>
              <Progress value={draft.step >= i ? 1 : 0} />
              <Text
                variant="caption"
                color={draft.step === i ? colors.ink : colors.muted}
              >
                {i + 1}. {step}
              </Text>
            </View>
          ))}
        </View>
        <Motion key={draft.step} preset="transition" direction={direction}>
          <Text
            variant="display"
            style={{
              fontSize: wide ? 54 : formatStep ? 28 : 40,
              lineHeight: wide ? 58 : formatStep ? 32 : 44,
              marginBottom: 10,
            }}
          >
            {
              [
                "Qual vai ser a disputa?",
                "Como vai funcionar?",
                "Tudo pronto para começar?",
              ][draft.step]
            }
          </Text>
          {!formatStep && (
            <Text color={colors.muted} style={{ marginBottom: 28 }}>
              {draft.step === 0
                ? "Toda grande rivalidade começa com uma ideia."
                : "Confira os detalhes. Depois é só reunir a galera."}
            </Text>
          )}
          {draft.step === 0 && (
            <Panel style={{ gap: 28 }}>
              <Field
                label="Nome do campeonato"
                placeholder="Ex.: Copa dos Amigos"
                value={draft.name}
                maxLength={60}
                onChangeText={(name) => {
                  update({ name });
                  setError("");
                }}
                error={error && !draft.name.trim() ? error : undefined}
              />
              <View style={{ gap: 12 }}>
                <Text variant="label">Modalidade</Text>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}
                >
                  {[
                    "Futebol",
                    "Videogame",
                    "Basquete",
                    "Vôlei",
                    "Truco",
                    "Xadrez",
                    "Outro",
                  ].map((modality) => (
                    <SelectionCard
                      key={modality}
                      label={modality}
                      icon={modalityIcon(modality)}
                      selected={draft.modality === modality}
                      onPress={() => {
                        update({ modality });
                        setError("");
                      }}
                      style={{ width: wide ? "23%" : "46%", flexGrow: 1 }}
                    />
                  ))}
                </View>
              </View>
              {draft.modality === "Outro" && (
                <Field
                  label="Qual modalidade?"
                  placeholder="Tênis de mesa, Mario Kart…"
                  value={draft.customModality}
                  onChangeText={(customModality) => update({ customModality })}
                  maxLength={40}
                />
              )}
            </Panel>
          )}
          {draft.step === 1 && (
            <Panel style={{ gap: 8, padding: 12 }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {["Mata-mata", "Pontos corridos"].map((label, i) => (
                  <Button
                    key={label}
                    label={label}
                    variant={!cup && league === !!i ? "secondary" : "outline"}
                    accessibilityState={{ selected: !cup && league === !!i }}
                    style={{ flex: i ? 1.35 : 1, paddingHorizontal: 2 }}
                    onPress={() => {
                      if (i) choose("local");
                      update({
                        format: i ? "league" : undefined,
                        capacity:
                          i && draft.capacity === 16 ? 8 : draft.capacity,
                      });
                    }}
                  />
                ))}
              </View>
              <Button
                label="Grupos + mata-mata"
                variant={cup ? "secondary" : "outline"}
                accessibilityState={{ selected: cup }}
                onPress={() => {
                  choose("local");
                  update({
                    format: "cup",
                    capacity: draft.capacity === 4 ? 8 : draft.capacity,
                  });
                }}
              />
              <Text color={colors.muted}>
                {cup
                  ? `${draft.capacity / 4} grupos de quatro · 3 rodadas. Dois por grupo avançam.`
                  : league
                    ? "Turno único. Todos se enfrentam uma vez."
                    : "Eliminação direta. Quem vence avança até a final."}
              </Text>
              <Text variant="label">Vagas</Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                {([4, 8, 16] as const)
                  .filter((n) => (cup ? n !== 4 : !league || n !== 16))
                  .map((capacity) => (
                    <Button
                      key={capacity}
                      label={`${capacity}`}
                      variant={
                        draft.capacity === capacity ? "primary" : "outline"
                      }
                      accessibilityState={{
                        selected: draft.capacity === capacity,
                      }}
                      onPress={() => update({ capacity })}
                      style={{ flex: 1 }}
                    />
                  ))}
              </View>
              <Text style={{ fontFamily: fonts.semibold }}>
                {rounds} rodadas · {games} partidas · 1 campeão
              </Text>
              <Text variant="caption" color={colors.muted}>
                {cup
                  ? "Somente neste dispositivo"
                  : league
                    ? available
                      ? "Neste dispositivo ou na sua conta"
                      : "Somente neste dispositivo · Sem nuvem"
                    : "Os confrontos serão sorteados com a sala completa."}
              </Text>
            </Panel>
          )}
          {draft.step === 2 && (
            <Panel style={{ gap: 14, padding: 16 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 16 }}
              >
                <View
                  style={{
                    padding: 16,
                    backgroundColor: colors.primarySoft,
                    borderRadius: 8,
                  }}
                >
                  <Icon
                    name={modalityIcon(draft.modality)}
                    size={32}
                    color={colors.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="title">{draft.name}</Text>
                  <Text color={colors.muted}>
                    {draft.modality === "Outro"
                      ? draft.customModality
                      : draft.modality}
                  </Text>
                </View>
              </View>
              {[
                [
                  "Formato",
                  cup
                    ? "Grupos + mata-mata"
                    : league
                      ? "Pontos corridos · Turno único"
                      : "Mata-mata",
                ],
                ["Participantes", `${draft.capacity} vagas`],
                ["Rodadas", `${rounds}`],
                ["Partidas previstas", `${games}`],
              ].map(([a, b]) => (
                <View
                  key={a}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <Text color={colors.muted}>{a}</Text>
                  <Text style={{ fontFamily: fonts.semibold }}>{b}</Text>
                </View>
              ))}
              <View style={{ gap: 12 }}>
                <View
                  style={{
                    gap: 4,
                    backgroundColor: colors.background,
                    padding: 12,
                    borderRadius: 8,
                  }}
                >
                  <Text variant="label">Placar e desempate</Text>
                  <Text>
                    {cup ? (
                      `${draft.capacity / 4} grupos de quatro. Vitória 3 · Empate 1 · Derrota 0. Pontos, saldo e pontos marcados. Empate decisivo exige ordem manual. Dois por grupo avançam. No mata-mata, escolha o vencedor em caso de empate.`
                    ) : league ? (
                      "Vitória 3 · Empate 1 · Derrota 0. Classificação por pontos de liga, saldo e pontos marcados. Se os líderes continuarem empatados ao final, o organizador escolhe o campeão."
                    ) : (
                      <>
                        Registre os pontos de cada participante. Quem fizer mais
                        pontos avança. Em caso de empate, resolva pelo critério
                        da modalidade e selecione manualmente o vencedor.
                      </>
                    )}
                  </Text>
                </View>
                {cup ? (
                  <Notice message="Somente neste dispositivo · Sem nuvem" />
                ) : league && !available ? (
                  <Notice message="Somente neste dispositivo. Criação e cópia na nuvem indisponíveis para pontos corridos." />
                ) : (
                  <>
                    <Text variant="heading">Onde deseja salvar?</Text>
                    <View
                      style={{
                        flexDirection: compact ? "column" : "row",
                        gap: 12,
                      }}
                    >
                      <SelectionCard
                        label="Neste dispositivo"
                        icon="phone-portrait-outline"
                        selected={destination === "local"}
                        onPress={() => choose("local")}
                        style={{ flex: 1 }}
                      />
                      <SelectionCard
                        label="Na minha conta"
                        icon="cloud-outline"
                        selected={destination === "cloud"}
                        onPress={() => choose("cloud")}
                        style={{ flex: 1 }}
                      />
                    </View>
                    <Notice
                      message={
                        destination === "local"
                          ? "O campeonato será salvo neste dispositivo. Sem login e disponível offline."
                          : (cloudBlock ??
                            "O campeonato será salvo no servidor da sua conta e poderá ser aberto em outras sessões. A criação depende de confirmação online.")
                      }
                    />
                    {destination === "cloud" && !auth.session ? (
                      <Button
                        label="Entrar e continuar criação"
                        variant="outline"
                        onPress={() =>
                          router.push("/auth/sign-in?returnTo=create")
                        }
                      />
                    ) : null}
                    {destination === "cloud" && auth.session && !cloudBlock ? (
                      <Text variant="caption">
                        Conta: {auth.profile?.nickname ?? "Sua conta"}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            </Panel>
          )}
          {!cup && (!league || available) && pendingCreation && client ? (
            <View style={{ gap: 12, marginTop: 16 }}>
              <Notice message="Há uma criação sem confirmação. Retome os dados da tentativa anterior para conferir o campeonato antes de criar outro." />
              <Button
                label="Retomar criação pendente"
                variant="outline"
                loading={busy}
                onPress={async () => {
                  if (submitting.current) return;
                  submitting.current = true;
                  setBusy(true);
                  try {
                    const r = await client.retryCreation();
                    reset();
                    router.replace(
                      `/tournament/${r.tournamentId}/lobby?source=cloud`,
                    );
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    submitting.current = false;
                    setBusy(false);
                  }
                }}
              />
            </View>
          ) : null}
          {!!error && (
            <View style={{ marginTop: 16 }}>
              <Notice tone="error" message={error} />
            </View>
          )}
          <View
            style={{
              flexDirection: compact ? "column-reverse" : "row",
              gap: 12,
              justifyContent: "space-between",
              marginTop: formatStep ? 12 : 24,
            }}
          >
            <Button
              label="Descartar"
              variant="ghost"
              onPress={() => setDiscard(true)}
            />
            {draft.step < 2 ? (
              <Button label="Continuar" icon="arrow-forward" onPress={next} />
            ) : destination === "cloud" && cloudBlock ? (
              <Button
                label="Continuar neste dispositivo"
                variant="outline"
                onPress={() => choose("local")}
              />
            ) : (
              <Button
                label="Criar campeonato"
                icon="add"
                loading={busy}
                onPress={submit}
              />
            )}
          </View>
          {formatStep && (
            <Text
              variant="caption"
              color={colors.muted}
              style={{ marginTop: 12, textAlign: "center" }}
            >
              Grupos + mata-mata · 8 ou 16 vagas
            </Text>
          )}
          <Text
            variant="caption"
            color={colors.muted}
            style={{ marginTop: 16, textAlign: "center" }}
          >
            O rascunho é salvo neste dispositivo até a criação.
          </Text>
        </Motion>
      </View>
      <ConfirmDialog
        visible={discard}
        title="Descartar rascunho?"
        description="As informações desta criação serão apagadas."
        confirmLabel="Descartar"
        destructive
        onCancel={() => setDiscard(false)}
        onConfirm={() => {
          reset();
          router.replace("/tournaments");
        }}
      />
    </Shell>
  );
}
