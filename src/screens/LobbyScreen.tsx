import React, { useCallback, useRef, useState } from "react";
import { View, type TextInput, useWindowDimensions } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Animated, {
  FadeInDown,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import { Shell } from "../components/Shell";
import { MatchReveal } from "../components/MatchReveal";
import {
  Text,
  Button,
  Panel,
  Field,
  Avatar,
  PageHeading,
  Progress,
  Notice,
  Chip,
  Icon,
  ConfirmDialog,
} from "../components/ui";
import { TournamentTabs, MissingTournament } from "../components/tournament";
import { useAppStore } from "../store/useAppStore";
import { useMotionPreference } from "../hooks/useReducedMotion";
import { motion } from "../theme/motion";
import { colors, tokens } from "../theme/tokens";
import { useTournament } from "../features/tournaments/useTournament";
import { RemoteTournamentNotice } from "../components/RemoteTournamentNotice";
import { ImportTournament } from "../components/ImportTournament";
import { useAuth } from "../features/auth/AuthProvider";
import { InviteManager } from "../components/InviteManager";
import { useParticipantDraft } from "../hooks/useParticipantDraft";

export function LobbyScreen() {
  const { id, created, showImport } = useLocalSearchParams<{
    id: string;
    created?: string;
    showImport?: string;
  }>();
  const source = useTournament(),
    auth = useAuth();
  const participantDraft = useParticipantDraft(
    source.tournament,
    `${source.client?.apiUrl}|${source.client?.userId}|${source.id}`,
    source.revision,
    source.cloud,
  );
  const t = participantDraft.tournament;
  const localProfile = useAppStore((s) => s.profile),
    profile = source.cloud
      ? { id: "", nickname: auth.profile?.nickname ?? "Sua conta" }
      : localProfile;
  const operationRef = useRef(false),
    suffix = source.cloud ? "?source=cloud" : "";
  const [name, setName] = useState(""),
    [error, setError] = useState(""),
    [removeId, setRemoveId] = useState<string | null>(null),
    [deleting, setDeleting] = useState(false),
    [drawing, setDrawing] = useState(false),
    [editingId, setEditingId] = useState<string | null>(null),
    [savingParticipants, setSavingParticipants] = useState(false);
  const nameInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  React.useEffect(() => {
    if (!editingId) return;
    // Focus after the edit action has released its pointer and the field is enabled.
    const frame = requestAnimationFrame(() => nameInput.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [editingId]);
  const { width } = useWindowDimensions();
  const wide = width >= tokens.breakpoints.desktop,
    compact = width < tokens.breakpoints.compact,
    { reduced, ready } = useMotionPreference();
  const drawingRef = useRef(false);
  useFocusEffect(
    useCallback(
      () => () => {
        // Router may keep this screen mounted underneath another route. Losing
        // focus closes presentation only; the already-saved draw stays intact.
        drawingRef.current = false;
        setDrawing(false);
      },
      [],
    ),
  );
  const finishDrawing = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setDrawing(false);
    router.replace(`/tournament/${id}/bracket${suffix}`);
  }, [id, suffix]);
  if (!t)
    return (
      <Shell>
        {source.cloud ? (
          <RemoteTournamentNotice
            source={source}
            onRetryConfirmed={participantDraft.clear}
          />
        ) : (
          <MissingTournament />
        )}
      </Shell>
    );
  const full = t.participants.length === t.capacity,
    hasProfile = t.participants.some((p) => p.profileId === profile.id);
  const dense = width < tokens.breakpoints.tablet && t.status === "draft";
  const duplicate =
    !!name.trim() &&
    t.participants.some(
      (p) =>
        p.id !== editingId &&
        p.displayName.toLocaleLowerCase("pt-BR") ===
          name.trim().toLocaleLowerCase("pt-BR"),
    );
  const add = async (n: string, profileId?: string) => {
    if (
      operationRef.current ||
      source.busy ||
      source.pending ||
      !source.canManage ||
      participantDraft.conflict
    )
      return;
    operationRef.current = true;
    try {
      if (source.cloud) {
        if (editingId) {
          const index = t.participants.findIndex((p) => p.id === editingId);
          participantDraft.stage(
            participantDraft.edits.map((p, i) =>
              i === index ? { ...p, displayName: n } : p,
            ),
          );
        } else
          participantDraft.stage([
            ...participantDraft.edits,
            { displayName: n },
          ]);
      } else if (editingId) {
        useAppStore.getState().rename(source.id, editingId, n);
      } else await source.add(n, profileId);
      setEditingId(null);
      setName("");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      operationRef.current = false;
    }
  };
  const checkpoint = async (start = false) => {
    if (!source.canManage || source.busy || source.pending)
      throw new Error("Aguarde a confirmação da tentativa anterior.");
    if (!participantDraft.dirty) return start ? source.start() : t;
    if (participantDraft.conflict)
      throw new Error(
        "A sala mudou durante a edição. Revise os participantes confirmados antes de enviar.",
      );
    const result = await source.client!.mutate(
      source.id,
      "confirm_participants",
      {
        participants: participantDraft.edits,
        ...(start ? { start: true } : {}),
      },
      participantDraft.revision,
    );
    participantDraft.clear();
    return result.tournament;
  };
  const start = async () => {
    // Read the current store as well as the ref: reduced motion may finish
    // synchronously before a second activation of the previous render arrives.
    const current = source.cloud
      ? t
      : useAppStore.getState().tournaments.find((item) => item.id === id);
    if (drawingRef.current || current?.status !== "draft") return;
    drawingRef.current = true;
    try {
      await checkpoint(true);
      if (!drawingRef.current) return;
      if (t.cup || t.format === "league" || (ready && reduced)) finishDrawing();
      else {
        // Prepare the destination behind the presentation. The route is not
        // focused until completion, so its focus-based data retention waits.
        router.prefetch(source.href("bracket"));
        setDrawing(true);
      }
    } catch (e) {
      drawingRef.current = false;
      setError((e as Error).message);
    }
  };
  return (
    <Shell>
      <RemoteTournamentNotice
        dense={dense}
        source={source}
        onRetryConfirmed={participantDraft.clear}
      />
      {dense ? (
        <View style={{ gap: 2 }}>
          <Text variant="label" color={colors.primaryDark}>
            {t.modality} /{" "}
            {t.cup
              ? "Grupos + mata-mata"
              : t.format === "league"
                ? "Pontos corridos"
                : "Mata-mata"}
          </Text>
          <Text
            variant="title"
            accessibilityRole="header"
            style={{ fontSize: 28, lineHeight: 32 }}
          >
            {t.name}
          </Text>
          <Text variant="caption" color={colors.muted}>
            {source.cloud
              ? `Na nuvem · ${source.canManage ? "Você organiza" : source.access?.role === "participant" ? "Você participa" : "Você acompanha"}`
              : "Neste dispositivo · Você organiza"}
          </Text>
        </View>
      ) : (
        <PageHeading
          eyebrow={`${t.modality} / ${t.cup ? "GRUPOS + MATA-MATA" : t.format === "league" ? "PONTOS CORRIDOS" : "MATA-MATA"}`}
          title={t.name}
          description={
            source.cloud
              ? `Na nuvem · ${t.capacity} vagas · ${source.canManage ? "Você organiza" : source.access?.role === "participant" ? "Você participa" : "Você acompanha"}`
              : `Neste dispositivo · ${t.capacity} vagas · Organizador: ${profile.nickname}`
          }
          action={
            <Chip
              label={
                t.status === "draft"
                  ? full
                    ? "Sala completa"
                    : "Aguardando participantes"
                  : t.status === "completed"
                    ? "Finalizado"
                    : "Torneio iniciado"
              }
              tone="orange"
            />
          }
        />
      )}
      {!source.cloud && showImport === "1" ? (
        <ImportTournament key={`${t.id}:return`} tournament={t} />
      ) : null}
      <TournamentTabs
        league={t.format === "league"}
        dense={dense}
        id={id}
        active="lobby"
      />
      {!dense && created === "1" && t.status === "draft" && (
        <View style={{ marginBottom: 20 }}>
          <Notice
            tone="success"
            message="Campeonato criado! Agora é hora de reunir a galera."
          />
        </View>
      )}
      <View style={{ flexDirection: wide ? "row" : "column", gap: 24 }}>
        <View style={{ flex: 1, gap: 20 }}>
          <Panel style={dense ? { gap: 10, padding: 14 } : { gap: 16 }}>
            <View
              style={{
                flexDirection: wide || dense ? "row" : "column",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: wide || dense ? "center" : "flex-start",
                gap: 8,
              }}
            >
              <Text
                variant="title"
                style={dense ? { fontSize: 21, lineHeight: 26 } : undefined}
              >
                A galera da disputa
              </Text>
              <Text variant="label" accessibilityLiveRegion="polite">
                {t.participants.length}/{t.capacity}{" "}
                {participantDraft.dirty
                  ? "no rascunho"
                  : dense
                    ? "vagas ocupadas"
                    : "confirmados"}
              </Text>
            </View>
            <Progress
              value={t.participants.length / t.capacity}
              label={`${t.participants.length} de ${t.capacity} participantes ${participantDraft.dirty ? "no rascunho" : "confirmados"}`}
            />
            {full && !participantDraft.dirty && t.status === "draft" && (
              <Animated.View
                entering={
                  reduced
                    ? undefined
                    : FadeInDown.duration(motion.duration.transition)
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: tokens.spacing.compact,
                  padding: tokens.spacing.compact,
                  backgroundColor: colors.primarySoft,
                  borderLeftWidth: tokens.border.emphasis,
                  borderLeftColor: colors.primary,
                  borderRadius: tokens.radius.sm,
                }}
              >
                <Icon
                  name="checkmark-circle-outline"
                  size={24}
                  color={colors.primaryDark}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="heading">Todo mundo confirmado.</Text>
                  <Text variant="caption" color={colors.muted}>
                    {source.canManage
                      ? "A sala está pronta. Você decide quando sortear."
                      : "A sala está pronta. Aguarde o sorteio do organizador."}
                  </Text>
                </View>
              </Animated.View>
            )}
            {t.status === "draft" && source.canManage && (
              <>
                <View
                  style={{
                    flexDirection: wide ? "row" : "column",
                    gap: 12,
                    alignItems: wide ? "flex-end" : undefined,
                  }}
                >
                  <Field
                    inputRef={nameInput}

                    label="Nome ou apelido"
                    value={name}
                    maxLength={40}
                    placeholder="Quem vai jogar?"
                    onChangeText={(n) => {
                      setName(n);
                      setError("");
                    }}
                    onSubmitEditing={() => add(name)}
                    editable={
                      (!full || !!editingId) &&
                      !source.busy &&
                      !source.pending &&
                      !participantDraft.conflict
                    }
                    containerStyle={{ flex: 1 }}
                  />
                  <Button
                    label={editingId ? "Salvar apelido" : "Adicionar"}
                    icon="add"
                    disabled={
                      (full && !editingId) ||
                      source.busy ||
                      source.pending ||
                      participantDraft.conflict
                    }
                    onPress={() => add(name)}
                  />
                </View>
                {editingId && (
                  <Button
                    label="Cancelar edição do apelido"
                    variant="ghost"
                    disabled={source.busy || source.pending}
                    onPress={() => {
                      setEditingId(null);
                      setName("");
                      setError("");
                    }}
                  />
                )}
                {duplicate && (
                  <Notice message="Esse apelido já está na sala. Você pode adicionar outro jogador com o mesmo nome; cada um terá sua própria identificação." />
                )}
                {!!error && <Notice tone="error" message={error} />}
                {!source.cloud ? (
                  <Button
                    label={
                      hasProfile
                        ? "Você está na disputa ✓"
                        : "Eu também vou jogar"
                    }
                    variant="outline"
                    icon="person-add-outline"
                    disabled={hasProfile || full}
                    onPress={() => add(profile.nickname, profile.id)}
                  />
                ) : null}
              </>
            )}
            {dense && created === "1" && !t.participants.length && (
              <Text
                variant="caption"
                color={colors.success}
                accessibilityLiveRegion="polite"
              >
                Campeonato criado! Agora é hora de reunir a galera.
              </Text>
            )}
            {dense && !source.cloud && (
              <Text variant="caption" color={colors.muted}>
                Organizador: {profile.nickname}
              </Text>
            )}
            {source.cloud && participantDraft.dirty && (
              <View style={{ gap: 12 }}>
                <Notice
                  message={
                    participantDraft.conflict
                      ? "A sala foi atualizada por outra sessão. Seu rascunho está preservado; revise a sala antes de confirmar."
                      : "Alterações ainda não enviadas. Confirme os participantes ou sorteie para salvar tudo de uma vez."
                  }
                />
                <Button
                  label={
                    savingParticipants
                      ? "Salvando participantes…"
                      : "Confirmar participantes"
                  }
                  disabled={
                    source.busy ||
                    source.pending ||
                    savingParticipants ||
                    participantDraft.conflict
                  }
                  onPress={async () => {
                    if (operationRef.current) return;
                    operationRef.current = true;
                    setSavingParticipants(true);
                    try {
                      await checkpoint();
                      setError("");
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      operationRef.current = false;
                      setSavingParticipants(false);
                    }
                  }}
                />
                <Button
                  label="Descartar rascunho e revisar sala"
                  variant="ghost"
                  disabled={source.busy || source.pending}
                  onPress={() => {
                    participantDraft.clear();
                    setEditingId(null);
                    setName("");
                    setError("");
                  }}
                />
              </View>
            )}
            <View style={{ gap: 8 }}>
              {Array.from({ length: t.capacity }, (_, i) => {
                const p = t.participants[i];
                return (
                  <Animated.View
                    key={p?.id ?? `slot-${i}`}
                    entering={
                      p && !reduced
                        ? FadeInDown.duration(motion.duration.selection)
                        : undefined
                    }
                    layout={
                      reduced
                        ? undefined
                        : LinearTransition.duration(motion.duration.selection)
                    }
                    style={{
                      flexDirection: "row",
                      flexWrap: compact ? "wrap" : "nowrap",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      borderWidth: 1,
                      borderStyle: p ? "solid" : "dashed",
                      borderColor: colors.border,
                      borderRadius: 8,
                      minHeight: 60,
                      backgroundColor: p ? colors.surface : colors.background,
                    }}
                  >
                    {p ? (
                      <Animated.View
                        entering={
                          reduced
                            ? undefined
                            : ZoomIn.duration(motion.duration.selection)
                        }
                      >
                        <Avatar name={p.displayName} />
                      </Animated.View>
                    ) : (
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text color={colors.muted}>
                          {String(i + 1).padStart(2, "0")}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text color={p ? colors.ink : colors.muted}>
                        {p?.displayName ?? "Vaga esperando um rival"}
                      </Text>
                      {p && (
                        <Text variant="caption" color={colors.muted}>
                          {(
                            source.cloud
                              ? source.access?.participantId === p.id
                              : p.profileId === profile.id
                          )
                            ? "Você · "
                            : ""}
                          Jogador {i + 1}
                        </Text>
                      )}
                    </View>
                    {p && t.status === "draft" && source.canManage && (
                      <View
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          width: compact ? "100%" : undefined,
                          justifyContent: "flex-end",
                        }}
                      >
                        <Button
                          label="Editar"
                          variant="ghost"
                          accessibilityLabel={`Editar ${p.displayName}, jogador ${i + 1}`}
                          disabled={
                            source.busy ||
                            source.pending ||
                            participantDraft.conflict
                          }
                          onPress={() => {
                            setName(p.displayName);
                            setEditingId(p.id);
                            setError("");
                          }}
                        />
                        <Button
                          label="Remover"
                          variant="ghost"
                          accessibilityLabel={`Remover ${p.displayName}, jogador ${i + 1}`}
                          disabled={
                            source.busy ||
                            source.pending ||
                            participantDraft.conflict
                          }
                          onPress={() => setRemoveId(p.id)}
                          style={{ paddingHorizontal: 6 }}
                        />
                      </View>
                    )}
                  </Animated.View>
                );
              })}
            </View>
          </Panel>
          {t.status === "draft" && !source.cloud && (
            <Panel style={{ gap: 12 }}>
              <Chip label="Ferramenta de demonstração" />
              <Text color={colors.muted}>
                Quer testar o fluxo? Preencha as vagas restantes com nomes de
                exemplo.
              </Text>
              <Button
                label="Preencher com participantes de exemplo"
                variant="outline"
                disabled={full}
                onPress={() => {
                  try {
                    useAppStore.getState().fillExamples(id);
                    setError("");
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              />
            </Panel>
          )}
        </View>
        <View style={{ width: wide ? 320 : undefined, gap: 20 }}>
          <Panel
            style={{
              gap: 18,
              borderTopWidth: 3,
              borderTopColor: colors.primary,
            }}
          >
            <Icon name="git-network-outline" size={30} />
            <Text variant="title">Quem enfrenta quem?</Text>
            <Text color={colors.muted}>
              {t.status === "draft"
                ? full
                  ? source.canManage
                    ? "Sorteie os confrontos para começar."
                    : "Aguarde o sorteio do organizador."
                  : "Complete a sala e deixe o sorteio definir os confrontos. Daqui até o troféu, vale cada ponto."
                : t.format === "league"
                  ? "O calendário está salvo neste dispositivo."
                  : "Os confrontos já foram sorteados e estão salvos. A disputa continua no chaveamento."}
            </Text>
            <Text variant="caption" color={colors.muted}>
              {t.cup
                ? 3 + Math.log2(t.capacity / 2)
                : t.format === "league"
                  ? t.capacity - 1
                  : Math.log2(t.capacity)}{" "}
              rodadas ·{" "}
              {t.cup
                ? t.capacity * 2 - 1
                : t.format === "league"
                  ? (t.capacity * (t.capacity - 1)) / 2
                  : t.capacity - 1}{" "}
              partidas
            </Text>
            <Button
              label={
                t.status === "draft"
                  ? "Sortear confrontos"
                  : t.cup
                    ? "Ver Copa"
                    : t.format === "league"
                      ? "Ver rodadas"
                      : "Ver chaveamento"
              }
              icon="shuffle"
              disabled={
                source.busy ||
                source.pending ||
                savingParticipants ||
                participantDraft.conflict ||
                (t.status === "draft" && (!full || !source.canManage))
              }
              onPress={() =>
                t.status === "draft"
                  ? start()
                  : router.push(source.href("bracket"))
              }
            />
            {t.status === "draft" && !full && (
              <Text variant="caption" color={colors.muted}>
                Faltam {t.capacity - t.participants.length} participantes para
                começar.
              </Text>
            )}
          </Panel>
          {source.cloud ? (
            <InviteManager
              key={`${source.id}:${source.client?.userId}`}
              tournamentId={source.id}
              canManage={source.canManage}
              status={t.status}
            />
          ) : showImport !== "1" ? (
            <ImportTournament key={`${t.id}:secondary`} tournament={t} />
          ) : null}
          {!source.cloud ? (
            <Button
              label="Excluir campeonato"
              variant="ghost"
              icon="trash-outline"
              onPress={() => setDeleting(true)}
            />
          ) : null}
        </View>
      </View>
      <ConfirmDialog
        visible={!!removeId}
        title="Remover participante?"
        description="A vaga ficará disponível para outro jogador."
        confirmLabel="Remover"
        destructive
        onCancel={() => setRemoveId(null)}
        onConfirm={async () => {
          if (
            operationRef.current ||
            source.busy ||
            source.pending ||
            !source.canManage ||
            participantDraft.conflict
          )
            return;
          operationRef.current = true;
          try {
            if (removeId) {
              if (source.cloud) {
                const index = t.participants.findIndex(
                  (p) => p.id === removeId,
                );
                participantDraft.stage(
                  participantDraft.edits.filter((_, i) => i !== index),
                );
                if (editingId === removeId) {
                  setEditingId(null);
                  setName("");
                }
              } else await source.remove(removeId);
            }
            setRemoveId(null);
            setError("");
          } catch (e) {
            setError((e as Error).message);
            setRemoveId(null);
          } finally {
            operationRef.current = false;
          }
        }}
      />
      <ConfirmDialog
        visible={deleting}
        title="Excluir campeonato?"
        description="O campeonato e todos os seus resultados serão apagados deste dispositivo. Essa ação não pode ser desfeita."
        confirmLabel="Excluir campeonato"
        destructive
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          useAppStore.getState().deleteTournament(id);
          router.replace("/tournaments");
        }}
      />
      {drawing && (
        <MatchReveal
          tournament={t}
          reduced={reduced}
          ready={ready}
          onComplete={finishDrawing}
        />
      )}
    </Shell>
  );
}
