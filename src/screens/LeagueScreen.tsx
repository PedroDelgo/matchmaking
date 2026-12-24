import React, { useState } from "react";
import { View, ScrollView, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { participantLabel as name } from "../features/tournaments/domain/labels";
import type { useTournament } from "../features/tournaments/useTournament";
import { RemoteTournamentNotice } from "../components/RemoteTournamentNotice";
import { Shell } from "../components/Shell";
import {
  Button,
  Field,
  Text,
  InteractiveCard,
  Progress,
  Notice,
  Panel,
} from "../components/ui";
import { colors, fonts } from "../theme/tokens";
import { useAppStore } from "../store/useAppStore";
import { standings, finalists } from "../features/tournaments/engine/league";
import type { Tournament, Match } from "../features/tournaments/domain/types";

type Source = ReturnType<typeof useTournament>;
const row = { flexDirection: "row", alignItems: "center", gap: 6 } as const;

function Result({
  t,
  m,
  source,
  close,
}: {
  t: Tournament;
  m: Match;
  source: Source;
  close: (saved?: Tournament) => void;
}) {
  const [a, setA] = useState(String(m.score1 ?? "")),
    [b, setB] = useState(String(m.score2 ?? "")),
    [error, setError] = useState("");
  const [revision] = useState(source.revision);
  const edit = m.status === "completed";
  return (
    <Panel style={{ padding: 14, gap: 14 }}>
      <Text variant="heading">
        {edit ? "Corrigir resultado" : "Registrar resultado"}
      </Text>
      <Text>
        {name(t, m.participant1Id)} × {name(t, m.participant2Id)}
      </Text>
      <View style={row}>
        <Field
          autoFocus
          containerStyle={{ flex: 1 }}
          label="Placar A"
          value={a}
          keyboardType="number-pad"
          onChangeText={setA}
        />
        <Field
          containerStyle={{ flex: 1 }}
          label="Placar B"
          value={b}
          keyboardType="number-pad"
          onChangeText={setB}
        />
      </View>
      <Text variant="caption">
        Empate vale 1 ponto para cada participante.
        {edit
          ? " A classificação será recalculada. Os outros placares serão mantidos."
          : ""}
      </Text>
      {revision !== source.revision && (
        <Notice message="A liga mudou. Cancele e confira o placar atualizado." />
      )}
      {!!error && <Notice tone="error" message={error} />}
      <Button
        label={edit ? "Salvar correção" : "Salvar resultado"}
        disabled={source.busy || source.pending || revision !== source.revision}
        onPress={async () => {
          if (![a, b].every((v) => /^\d+$/.test(v)))
            return setError("Informe dois placares inteiros não negativos.");
          try {
            close(
              await source.score(
                m.id,
                Number(a),
                Number(b),
                undefined,
                revision,
              ),
            );
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      />
      <Button label="Cancelar" variant="ghost" onPress={() => close()} />
    </Panel>
  );
}
function Table({ t }: { t: Tournament }) {
  const wide = useWindowDimensions().width >= 900;
  const [open, setOpen] = useState("");
  const columns = wide
    ? ["J", "V", "E", "D", "PF", "PC", "SG", "PTS"]
    : ["J", "SG", "PTS"];
  const metric = {
    width: wide ? 48 : 34,
    textAlign: "right",
    fontFamily: fonts.semibold,
  } as const;
  return (
    <View style={{ gap: 6 }}>
      <View style={[row, { paddingHorizontal: 9 }]}>
        <Text variant="label" style={{ flex: 1 }}>
          Posição
        </Text>
        {columns.map((v) => (
          <Text
            variant="caption"
            key={v}
            style={{ ...metric, fontVariant: ["tabular-nums"] }}
          >
            {v}
          </Text>
        ))}
      </View>
      {standings(t).map((p) => {
        const values = wide
          ? [
              p.played,
              p.wins,
              p.draws,
              p.losses,
              p.pointsFor,
              p.pointsAgainst,
              p.balance,
              p.leaguePoints,
            ]
          : [p.played, p.balance, p.leaguePoints];
        const expanded = open === p.participantId;
        return (
          <InteractiveCard
            key={p.participantId}
            accessibilityLabel={
              p.position +
              "º " +
              name(t, p.participantId) +
              ", " +
              p.leaguePoints +
              (p.leaguePoints === 1 ? " ponto, saldo " : " pontos, saldo ") +
              p.balance +
              ", detalhes"
            }
            accessibilityState={{ expanded }}
            onPress={() => setOpen(expanded ? "" : p.participantId)}
            style={{
              padding: 8,
              gap: 8,
              justifyContent: "center",
              minHeight: 48,
            }}
          >
            <View style={row}>
              <Text variant="label">{p.position}º</Text>
              <Text
                style={{ flex: 1, fontFamily: fonts.semibold }}
                numberOfLines={expanded ? undefined : 1}
              >
                {name(t, p.participantId)}
              </Text>
              {values.map((v, i) => (
                <Text
                  key={i}
                  style={{
                    ...metric,
                    fontVariant: ["tabular-nums"],
                    color:
                      i === values.length - 1 ? colors.primaryDark : colors.ink,
                  }}
                >
                  {v}
                </Text>
              ))}
            </View>
            {expanded && (
              <Text variant="caption">
                {p.played} jogos · {p.wins} vitórias · {p.draws} empates ·{" "}
                {p.losses} derrotas{"\n"}
                {p.pointsFor} pontos marcados · {p.pointsAgainst} sofridos ·
                saldo {p.balance}
                {"\n"}
                {p.leaguePoints} pontos de liga
              </Text>
            )}
          </InteractiveCard>
        );
      })}
      <Text variant="caption" color={colors.muted}>
        J jogos · SG saldo · PTS pontos de liga. Selecione uma linha para ver os
        detalhes.
      </Text>
      <Text variant="caption">
        Ordem por pontos de liga, saldo e pontos marcados. Vitória vale 3,
        empate 1 e derrota 0.
      </Text>
    </View>
  );
}

export function LeagueScreen({
  t,
  source,
  table = false,
  game,
}: {
  t: Tournament;
  source: Source;
  table?: boolean;
  game?: string;
}) {
  const next = t.matches.find((m) => m.status === "ready");
  const [tab, setTab] = useState(table || (!next && !game));
  const strip = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(
    t.matches.find((m) => m.id === game)?.roundIndex ?? next?.roundIndex ?? 0,
  );
  const [editing, setEditing] = useState(game),
    [choice, choose] = useState("");
  const [failure, setFailure] = useState("");
  const disabled = source.pending || source.busy;
  const match = source.canManage && t.matches.find((m) => m.id === editing);
  const leaders = finalists(t),
    done = t.matches.filter((m) => m.status === "completed").length;
  const tied = leaders.length > 1 && !t.championId;
  const lobby = () => router.push(source.href("lobby"));
  if (t.status === "draft")
    return (
      <Shell>
        <Button label="Retomar sala" onPress={lobby} />
      </Shell>
    );
  return (
    <Shell>
      <View style={{ gap: 12 }}>
        {source.cloud && (
          <>
            <RemoteTournamentNotice
              source={source}
              dense
              onRetryConfirmed={() => setEditing(undefined)}
            />
            <Text variant="caption">
              Na nuvem ·{" "}
              {source.canManage
                ? "Organizador"
                : source.access?.role === "participant"
                  ? "Participante · Somente leitura"
                  : "Espectador · Somente leitura"}
            </Text>
          </>
        )}
        {!!failure && <Notice tone="error" message={failure} />}
        <View
          style={[row, { justifyContent: "space-between", flexWrap: "wrap" }]}
        >
          <Text variant="label" color={colors.primaryDark}>
            Pontos corridos
          </Text>
          <Text variant="caption">
            {done}/{t.matches.length} jogos
          </Text>
        </View>
        <Text variant="title" accessibilityRole="header" numberOfLines={2}>
          {t.name}
        </Text>
        <Progress value={done / t.matches.length} label="Progresso da liga" />
        {match ? (
          <Result
            key={match.id}
            t={t}
            source={source}
            m={match}
            close={(saved) => {
              setEditing(undefined);
              choose("");
              if (saved) {
                const updated = saved;
                if (finalists(updated).length) setTab(true);
                else if (
                  match.status === "ready" &&
                  updated.rounds[index].status === "completed"
                ) {
                  const pending = updated.matches.find(
                    (m) => m.status === "ready",
                  );
                  if (pending) setIndex(pending.roundIndex);
                }
              }
            }}
          />
        ) : (
          <>
            {t.championId && (
              <Panel
                style={{
                  gap: 4,
                  padding: 14,
                  backgroundColor: colors.primarySoft,
                }}
              >
                <Text variant="label">Campeão da liga</Text>
                <Text variant="title">{name(t, t.championId)}</Text>
                <Text variant="caption">
                  {t.decision
                    ? "Desempate manual confirmado pelo organizador"
                    : "Classificação final"}{" "}
                  · {done} jogos
                </Text>
              </Panel>
            )}
            {tied && tab && !source.canManage && (
              <Notice message="Empate na liderança. Aguarde a decisão do organizador." />
            )}
            {tied && tab && source.canManage && (
              <Panel style={{ padding: 14, gap: 8 }}>
                <Text variant="heading">Empate na liderança</Text>
                <Text>
                  Os três critérios empataram. Organizador, escolha o campeão
                  entre os líderes.
                </Text>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {leaders.map((p) => (
                    <Button
                      key={p.participantId}
                      label={name(t, p.participantId)}
                      style={{
                        flexBasis: "47%",
                        flexGrow: 1,
                        paddingHorizontal: 4,
                      }}
                      variant={
                        choice === p.participantId ? "secondary" : "outline"
                      }
                      accessibilityState={{
                        selected: choice === p.participantId,
                      }}
                      onPress={() => choose(p.participantId)}
                    />
                  ))}
                </View>
                <Button
                  label="Confirmar campeão"
                  disabled={
                    disabled || !leaders.some((p) => p.participantId === choice)
                  }
                  onPress={async () => {
                    setFailure("");
                    try {
                      if (source.cloud)
                        await source.client!.mutate(
                          source.id,
                          "decide_league_title",
                          { participantId: choice },
                          source.revision,
                        );
                      else useAppStore.getState().decideChampion(t.id, choice);
                      choose("");
                    } catch (e) {
                      setFailure((e as Error).message);
                    }
                  }}
                />
              </Panel>
            )}
            <View style={row}>
              {["Rodadas", "Classificação"].map((label, i) => (
                <Button
                  key={label}
                  label={label}
                  style={{ flex: 1, paddingHorizontal: 4 }}
                  variant={tab === !!i ? "secondary" : "outline"}
                  accessibilityState={{ selected: tab === !!i }}
                  onPress={() => setTab(!!i)}
                />
              ))}
            </View>
            {tab ? (
              <Table t={t} />
            ) : (
              <>
                <ScrollView
                  ref={strip}
                  onContentSizeChange={() => {
                    if (index >= 4)
                      strip.current?.scrollToEnd({ animated: false });
                  }}
                  horizontal
                  contentContainerStyle={{ gap: 8, padding: 3 }}
                >
                  {t.rounds.map((r) => (
                    <Button
                      key={r.id}
                      label={"R" + (r.index + 1)}
                      accessibilityLabel={r.label}
                      variant={r.index === index ? "primary" : "outline"}
                      accessibilityState={{ selected: r.index === index }}
                      onPress={() => setIndex(r.index)}
                    />
                  ))}
                </ScrollView>
                <Text variant="label">
                  {t.rounds[index].label} ·{" "}
                  {t.rounds[index].status === "completed"
                    ? "Concluída"
                    : "Em disputa"}
                </Text>
                {t.matches
                  .filter((m) => m.roundIndex === index)
                  .map((m) => {
                    const a = name(t, m.participant1Id),
                      b = name(t, m.participant2Id),
                      ready = m.status === "ready",
                      score = ready ? "×" : m.score1 + " : " + m.score2;
                    return (
                      <InteractiveCard
                        key={m.id}
                        accessibilityLabel={
                          (source.canManage
                            ? ready
                              ? "Registrar "
                              : "Corrigir "
                            : "") +
                          a +
                          " × " +
                          b +
                          " · " +
                          score
                        }
                        disabled={!source.canManage || disabled}
                        accessibilityRole={source.canManage ? "button" : "text"}
                        onPress={() => {
                          if (source.canManage) setEditing(m.id);
                        }}
                        style={{ padding: 12, gap: 6 }}
                      >
                        <View style={row}>
                          <Text style={{ flex: 1, textAlign: "right" }}>
                            {a}
                          </Text>
                          <Text
                            variant="heading"
                            style={{
                              minWidth: 60,
                              maxWidth: "40%",
                              textAlign: "center",
                            }}
                          >
                            {score}
                          </Text>
                          <Text style={{ flex: 1 }}>{b}</Text>
                        </View>
                        <Text
                          variant="caption"
                          color={colors.primaryDark}
                          style={{ textAlign: "center" }}
                        >
                          {!source.canManage
                            ? ready
                              ? "A disputar"
                              : m.winnerId
                                ? "Finalizado"
                                : "Empate"
                            : ready
                              ? "Registrar resultado"
                              : (m.winnerId ? "Finalizado" : "Empate") +
                                " · Corrigir"}
                        </Text>
                      </InteractiveCard>
                    );
                  })}
                {tied && source.canManage && (
                  <Button
                    label="Decidir campeão"
                    onPress={() => setTab(true)}
                  />
                )}
              </>
            )}
            <Button label="Ver sala" variant="ghost" onPress={lobby} />
          </>
        )}
      </View>
    </Shell>
  );
}
