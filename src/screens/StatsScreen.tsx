import { CupScreen } from "./CupScreen";
import { LeagueScreen } from "./LeagueScreen";
import React, { useState } from "react";
import { View, ScrollView, Pressable, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { Shell } from "../components/Shell";
import {
  Text,
  Panel,
  Button,
  PageHeading,
  Avatar,
  EmptyState,
} from "../components/ui";
import {
  CompetitionHeading,
  TournamentTabs,
  MissingTournament,
} from "../components/tournament";
import { useTournament } from "../features/tournaments/useTournament";
import { RemoteTournamentNotice } from "../components/RemoteTournamentNotice";
import {
  getRanking,
  getTournamentStats,
} from "../features/tournaments/engine/tournament";
import { colors, fonts, tokens } from "../theme/tokens";
import type { Tournament } from "../features/tournaments/domain/types";
import { participantLabel } from "../features/tournaments/domain/labels";
export function StatsScreen() {
  const source = useTournament(),
    { id } = source,
    t = source.tournament;
  const { width } = useWindowDimensions();
  const dense = width < tokens.breakpoints.tablet;
  const narrow = width <= 320;
  const [full, setFull] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  if (!t)
    return (
      <Shell>
        {source.cloud ? (
          <RemoteTournamentNotice source={source} />
        ) : (
          <MissingTournament />
        )}
      </Shell>
    );
  if (t.cup) return <CupScreen key={t.id} t={t} />;
  if (t.format === "league")
    return (
      <LeagueScreen
        source={source}
        key={
          source.cloud
            ? source.client?.userId + ":" + source.id + ":" + source.revision
            : t.id
        }
        t={t}
        table
      />
    );
  const stats = getTournamentStats(t),
    ranking = getRanking(t),
    player = ranking.find((p) => p.participantId === selected);
  return (
    <Shell>
      <RemoteTournamentNotice dense={dense} source={source} />
      {dense ? (
        <CompetitionHeading t={t} cloud={source.cloud} />
      ) : (
        <PageHeading
          eyebrow={`${t.modality} / MATA-MATA`}
          title={t.name}
          description="Cada ponto conta. Acompanhe os números da disputa."
        />
      )}
      <TournamentTabs dense={dense} id={id} active="stats" />
      {dense ? (
        <View
          style={{
            backgroundColor: colors.ink,
            flexDirection: "row",
            borderRadius: 12,
            paddingVertical: narrow ? 4 : 8,
            marginBottom: narrow ? 2 : 6,
          }}
        >
          {[
            [stats.completed + "/" + stats.expected, "Partidas concluídas"],
            [stats.totalPoints, "Pontos marcados"],
            [stats.highestScore, "Maior placar"],
          ].map(([value, label], index) => (
            <View
              key={label}
              style={{
                flex: 1,
                paddingHorizontal: 6,
                alignItems: "center",
                borderLeftWidth: index ? 1 : 0,
                borderColor: colors.muted,
              }}
            >
              <Text
                variant="title"
                color={index ? colors.white : colors.primary}
                style={{
                  fontSize: 26,
                  lineHeight: 30,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {value}
              </Text>
              <Text
                variant="caption"
                color={colors.inverseMuted}
                style={{ textAlign: "center", fontSize: 12, lineHeight: 16 }}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 28,
          }}
        >
          {[
            { n: stats.players, label: "Participantes" },
            {
              n: `${stats.completed}/${stats.expected}`,
              label: "Partidas concluídas",
            },
            { n: stats.totalPoints, label: "Pontos marcados" },
            { n: stats.highestScore, label: "Maior placar individual" },
          ].map((item, index) => (
            <Panel
              key={item.label}
              style={{
                flexGrow: 1,
                flexBasis: 140,
                gap: 8,
                backgroundColor:
                  index === 1 ? colors.surfaceDark : colors.surface,
                borderColor: index === 1 ? colors.surfaceDark : colors.border,
              }}
            >
              <Text
                variant="display"
                color={index === 1 ? colors.primary : colors.ink}
                style={{
                  fontSize: 40,
                  lineHeight: 44,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {item.n}
              </Text>
              <Text
                variant="caption"
                color={index === 1 ? colors.inverseMuted : colors.muted}
              >
                {item.label}
              </Text>
            </Panel>
          ))}
        </View>
      )}
      {!ranking.length ? (
        <EmptyState
          title="A disputa ainda não começou."
          description="Adicione jogadores para acompanhar suas estatísticas."
          actionLabel="Ir para a sala"
          onAction={() => router.replace(source.href("lobby"))}
        />
      ) : (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              marginBottom: dense ? 4 : 16,
            }}
          >
            <Text
              variant="title"
              style={dense ? { fontSize: 21, lineHeight: 26 } : undefined}
            >
              Ranking da disputa
            </Text>
            {dense ? (
              <Button
                variant="ghost"
                label={full ? "Resumo" : "Tabela completa"}
                style={{ paddingHorizontal: 4 }}
                onPress={() => {
                  setSelected(null);
                  setFull(!full);
                }}
              />
            ) : null}
          </View>
          {dense && !full ? (
            <MobileRanking tournament={t} ranking={ranking} />
          ) : (
            <>
              <Panel style={{ padding: 0, overflow: "hidden" }}>
                <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
                  <View style={{ minWidth: 620, flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        paddingHorizontal: 20,
                        paddingVertical: 14,
                        backgroundColor: colors.backgroundSecondary,
                      }}
                    >
                      <Text variant="label" style={{ width: 40 }}>
                        #
                      </Text>
                      <Text variant="label" style={{ flex: 1, minWidth: 180 }}>
                        Jogador
                      </Text>
                      {["J", "V", "D", "PF", "PS", "Saldo"].map((col) => (
                        <Text
                          key={col}
                          variant="label"
                          style={{ width: 48, textAlign: "right" }}
                        >
                          {col}
                        </Text>
                      ))}
                    </View>
                    {ranking.map((p) => (
                      <View
                        key={p.participantId}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          paddingHorizontal: 20,
                          paddingVertical: 14,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          backgroundColor:
                            t.championId === p.participantId
                              ? colors.primarySoft
                              : colors.surface,
                        }}
                      >
                        <Text variant="label" style={{ width: 40 }}>
                          {String(p.position).padStart(2, "0")}
                        </Text>
                        <View
                          style={{
                            flex: 1,
                            minWidth: 180,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <Avatar name={p.displayName} size={30} />
                          <Button
                            label={`${participantLabel(t, p.participantId)}${p.participantId === t.championId ? " 🏆" : ""}`}
                            variant="ghost"
                            onPress={() => setSelected(p.participantId)}
                            style={{ paddingHorizontal: 0, flexShrink: 1 }}
                          />
                        </View>
                        {[
                          p.played,
                          p.wins,
                          p.losses,
                          p.pointsFor,
                          p.pointsAgainst,
                          p.balance,
                        ].map((v, i) => (
                          <Text
                            key={i}
                            style={{
                              width: 48,
                              textAlign: "right",
                              fontFamily: i === 1 ? fonts.bold : fonts.regular,
                            }}
                          >
                            {v}
                          </Text>
                        ))}
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </Panel>
              <Text
                variant="caption"
                color={colors.muted}
                style={{ marginTop: 14 }}
              >
                J: jogos · V: vitórias · D: derrotas · PF/PS: pontos
                marcados/sofridos.
              </Text>
            </>
          )}
          <Text variant="caption" color={colors.muted} style={{ marginTop: 8 }}>
            Classificação estatística: vitórias, saldo, pontos marcados, nome e
            identificador. O campeão é definido pelo chaveamento. Toque no nome
            para ver os detalhes.
          </Text>
          {(!dense || full) && player && (
            <Panel style={{ marginTop: 24, gap: 16 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <Text variant="title">
                  {participantLabel(t, player.participantId)}
                </Text>
                <Button
                  label="Fechar detalhes"
                  variant="ghost"
                  onPress={() => setSelected(null)}
                />
              </View>
              <Text>
                {player.wins} vitórias · {player.losses} derrotas ·{" "}
                {Math.round(player.winRate * 100)}% de aproveitamento
              </Text>
              <Text color={colors.muted}>
                {player.pointsFor} pontos marcados · {player.pointsAgainst}{" "}
                sofridos · Saldo {player.balance}
              </Text>
              <Text color={colors.muted}>
                Maior sequência: {player.longestWinStreak} vitória
                {player.longestWinStreak === 1 ? "" : "s"} neste campeonato.
              </Text>
            </Panel>
          )}
        </>
      )}
    </Shell>
  );
}

type Standing = ReturnType<typeof getRanking>[number];
function MobileRanking({
  tournament: t,
  ranking,
}: {
  tournament: Tournament;
  ranking: Standing[];
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const details = React.useRef<React.ElementRef<typeof View>>(null);
  React.useEffect(() => {
    const node = details.current;
    if (
      expanded &&
      node &&
      "scrollIntoView" in node &&
      typeof node.scrollIntoView === "function"
    ) {
      node.scrollIntoView({ block: "center" });
    }
  }, [expanded]);
  const narrow = useWindowDimensions().width <= 320;
  const numeric = { width: narrow ? 50 : 56, textAlign: "right" as const };
  return (
    <Panel style={{ padding: 0 }}>
      <View
        style={{
          flexDirection: "row",
          paddingHorizontal: narrow ? 8 : 12,
          paddingVertical: narrow ? 4 : 6,
        }}
      >
        <Text variant="caption" style={{ width: 24 }}>
          #
        </Text>
        <Text variant="caption" style={{ flex: 1 }}>
          Jogador
        </Text>
        <Text variant="caption" style={numeric}>
          Vitórias
        </Text>
        <Text variant="caption" style={numeric}>
          Saldo
        </Text>
        <View style={{ width: 20 }} />
      </View>
      {ranking.map((p) => {
        const name = participantLabel(t, p.participantId);
        const champion = t.championId === p.participantId;
        const open = expanded === p.participantId;
        return (
          <View
            key={p.participantId}
            style={{ borderTopWidth: 1, borderColor: colors.border }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${p.position}º, ${name}${champion ? ", campeão" : ""}, ${p.wins} vitórias, saldo ${p.balance}`}
              accessibilityState={{ expanded: open }}
              onPress={() => setExpanded(open ? null : p.participantId)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                minHeight: 48,
                paddingHorizontal: narrow ? 8 : 12,
                paddingVertical: narrow ? 4 : 8,
                backgroundColor: champion ? colors.primarySoft : colors.surface,
              }}
            >
              <Text variant="caption" style={{ width: 24 }}>
                {p.position}
              </Text>
              <Text
                style={{
                  flex: 1,
                  minWidth: 0,
                  ...(narrow ? { lineHeight: 18 } : {}),
                  fontSize: 14,
                  fontFamily: fonts.bold,
                }}
              >
                {name}
                {champion ? " 🏆" : ""}
              </Text>
              <Text
                style={[
                  numeric,
                  { fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                ]}
              >
                {p.wins}
              </Text>
              <Text style={[numeric, { fontVariant: ["tabular-nums"] }]}>
                {p.balance > 0 ? "+" : ""}
                {p.balance}
              </Text>
              <Text style={{ width: 20, textAlign: "right" }}>
                {open ? "⌃" : "⌄"}
              </Text>
            </Pressable>
            {open && (
              <View
                style={{
                  padding: 12,
                  gap: 6,
                  backgroundColor: colors.backgroundSecondary,
                }}
                ref={details}
              >
                <Text variant="caption">
                  {p.played} jogos · {p.losses} derrotas ·{" "}
                  {Math.round(p.winRate * 100)}% de aproveitamento
                </Text>
                <Text variant="caption">
                  {p.pointsFor} pontos marcados · {p.pointsAgainst} sofridos
                </Text>
                <Text variant="caption">
                  Maior sequência de vitórias: {p.longestWinStreak}
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </Panel>
  );
}
