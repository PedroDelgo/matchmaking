import React, { useState } from "react";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { Shell } from "../components/Shell";
import {
  Text,
  Button,
  Panel,
  Icon,
  InteractiveCard,
  Progress,
} from "../components/ui";
import { TournamentListFeedback } from "../components/TournamentListFeedback";
import { Motion } from "../components/Motion";
import { participantLabel } from "../features/tournaments/domain/labels";
import { TournamentGrid, tournamentItems } from "../components/TournamentGrid";
import { useAppStore } from "../store/useAppStore";
import { colors, fonts, tokens, typography } from "../theme/tokens";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import { useRemoteTournaments } from "../features/tournaments/remote/RemoteProvider";
import { CloudListNotice } from "../components/CloudListNotice";
import { useRemoteListRefresh } from "../hooks/useRemoteListRefresh";
import { useAuth } from "../features/auth/AuthProvider";
import { TournamentOriginFilter } from "../components/TournamentFilters";
import { useDisplayIdentity } from "../hooks/useDisplayIdentity";

function HomeCounters({
  scope,
  total,
  ongoing,
  finished,
  wide,
}: {
  scope: string;
  total: number;
  ongoing: number;
  finished: number;
  wide: boolean;
}) {
  return (
    <View testID="home-counters">
      <Text variant="caption" color={colors.muted}>
        {scope}
      </Text>
      <View
        style={{
          flexDirection: "row",
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingVertical: 24,
          marginBottom: 24,
        }}
      >
        {[
          { n: total, label: "Campeonatos", icon: "trophy-outline" as const },
          { n: ongoing, label: "Em andamento", icon: "flash-outline" as const },
          {
            n: finished,
            label: "Concluídos",
            icon: "checkmark-circle-outline" as const,
          },
        ].map((stat, i) => (
          <View
            key={stat.label}
            style={{
              flex: 1,
              flexDirection: wide ? "row" : "column",
              alignItems: wide ? "center" : "flex-start",
              gap: wide ? 14 : 6,
              paddingLeft: i ? (wide ? 32 : 16) : 0,
              borderLeftWidth: i ? 1 : 0,
              borderLeftColor: colors.border,
            }}
          >
            {wide && <Icon name={stat.icon} size={24} color={colors.muted} />}
            <Text variant="title" style={{ fontSize: 34, lineHeight: 38 }}>
              {String(stat.n).padStart(2, "0")}
            </Text>
            <Text variant="caption" color={colors.muted}>
              {stat.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function BracketArtwork() {
  return (
    <View
      accessible
      accessibilityLabel="Ilustração de um chaveamento rumo ao troféu"
      style={{
        width: 300,
        height: 260,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          width: 206,
          height: 206,
          borderRadius: 103,
          borderWidth: 1,
          borderColor: colors.inverseBorder,
        }}
      />
      <View
        style={{
          position: "absolute",
          width: 264,
          height: 264,
          borderRadius: 132,
          borderWidth: 1,
          borderColor: colors.inverseBorder,
        }}
      />
      {[-1, 1].map((side) => (
        <View
          key={side}
          style={{
            position: "absolute",
            left: side === -1 ? 0 : undefined,
            right: side === 1 ? 0 : undefined,
            top: 65,
            width: 100,
            height: 132,
          }}
        >
          {[0, 1].map((i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                top: i * 92,
                width: 70,
                height: 40,
                borderRadius: 6,
                backgroundColor: colors.inverseSurface,
                borderWidth: 1,
                borderColor: colors.inverseBorder,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 5,
                  backgroundColor: colors.inverseSecondary,
                  borderRadius: 2,
                }}
              />
            </View>
          ))}
          <View
            style={{
              position: "absolute",
              top: 20,
              left: side === -1 ? 70 : undefined,
              right: side === 1 ? 70 : undefined,
              width: 22,
              height: 92,
              borderWidth: 1,
              borderLeftWidth: side === -1 ? 0 : 1,
              borderRightWidth: side === 1 ? 0 : 1,
              borderColor: colors.inverseSecondary,
            }}
          />
        </View>
      ))}
      <View
        style={{
          width: 100,
          height: 120,
          backgroundColor: colors.primary,
          transform: [{ rotate: "-7deg" }],
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="trophy-outline" size={60} />
      </View>
      <View
        style={{
          position: "absolute",
          bottom: 10,
          backgroundColor: colors.ink,
          paddingHorizontal: 14,
          paddingVertical: 8,
          transform: [{ rotate: "-3deg" }],
        }}
      >
        <Text variant="label" color={colors.white}>
          A resenha vale um troféu.
        </Text>
      </View>
    </View>
  );
}
function ResumeCard({
  item,
}: {
  item: ReturnType<typeof tournamentItems>[number];
}) {
  const { tournament, summary } = item;
  const t = (tournament ?? summary)!;
  const draft = t.status === "draft";
  const next = tournament?.matches.find((m) => m.status === "ready");
  const matchup =
    tournament && next
      ? `${participantLabel(tournament, next.participant1Id)} × ${participantLabel(tournament, next.participant2Id)}`
      : undefined;
  const round =
    next &&
    (tournament?.cup
      ? (tournament.cup.bracket?.rounds[next.roundIndex]?.label ??
        "Grupo " +
          "ABCD"[
            tournament.cup.groups.findIndex((p) =>
              p.games.matches.some((m) => m.id === next.id),
            )
          ] +
          " · Rodada " +
          (next.roundIndex + 1))
      : tournament?.rounds[next.roundIndex]?.label);
  const count = draft
    ? (tournament?.participants.length ?? summary!.participantCount)
    : (tournament?.matches.filter((m) => m.status === "completed").length ??
      summary!.completedMatches);
  const total = draft
    ? t.capacity
    : tournament?.cup
      ? t.capacity * 2 - 1
      : t.format === "league"
        ? (t.capacity * (t.capacity - 1)) / 2
        : t.capacity - 1;
  const origin = summary ? "Na nuvem" : "Neste dispositivo";
  const action = draft
    ? "Retomar sala"
    : tournament?.format === "league" && !next
      ? "Decidir campeão"
      : "Continuar disputa";
  return (
    <InteractiveCard
      accessibilityLabel={`Abrir ${t.name}`}
      accessibilityHint={[origin, matchup, action].filter(Boolean).join(". ")}
      onPress={() =>
        router.push(
          summary
            ? `/tournament/${summary.tournamentId}?source=cloud`
            : `/tournament/${tournament!.id}`,
        )
      }
      style={{
        padding: 16,
        backgroundColor: colors.ink,
        borderColor: colors.ink,
        gap: 10,
        borderRadius: tokens.radius.hero,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: 6,
          flexWrap: "wrap",
        }}
      >
        <Text variant="label" color={colors.primary}>
          {draft ? "Em preparação" : "Em andamento"}
        </Text>
        <Text variant="caption" color={colors.inverseMuted}>
          {count}/{total} {draft ? "participantes" : "jogos"}
        </Text>
      </View>
      <Progress
        label={draft ? "Ocupação das vagas" : "Progresso do campeonato"}
        value={count / total}
      />
      <View style={{ gap: 2 }}>
        <Text
          variant="title"
          accessibilityRole="header"
          color={colors.white}
          style={{ fontSize: 28, lineHeight: 32 }}
        >
          {t.name}
        </Text>
        <Text variant="caption" color={colors.inverseMuted}>
          {origin} · {t.modality}
          {tournament?.cup
            ? " · Grupos + mata-mata"
            : t.format === "league"
              ? " · Pontos corridos"
              : ""}
          {summary
            ? ` · atualizado em ${new Date(summary.updatedAt).toLocaleDateString("pt-BR")}`
            : ""}
        </Text>
      </View>
      {matchup && (
        <View style={{ gap: 2 }}>
          <Text variant="caption" color={colors.inverseMuted}>
            Próximo confronto · {round}
          </Text>
          <Text variant="heading" color={colors.white}>
            {matchup}
          </Text>
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: colors.primary,
          minHeight: 48,
          borderRadius: 10,
          paddingHorizontal: 14,
        }}
      >
        <Text style={{ fontFamily: fonts.bold, flexShrink: 1 }}>{action}</Text>
        <Icon name="arrow-forward" size={20} />
      </View>
    </InteractiveCard>
  );
}
export function HomeScreen() {
  const remote = useRemoteTournaments(),
    [source, setSource] = useState("all");
  const auth = useAuth();
  useRemoteListRefresh(remote.client);
  const tournaments = useAppStore((s) => s.tournaments);
  const identity = useDisplayIdentity();
  const { desktop: wide, tablet, compact } = useResponsiveLayout();
  const total = tournaments.length + remote.items.length;
  const local = source === "cloud" ? [] : tournaments;
  const cloud = source === "local" ? [] : remote.items;
  const first = tournamentItems(local, cloud, true)[0];
  const featured =
    first && (first.tournament ?? first.summary)!.status !== "completed"
      ? first
      : undefined;
  const firstAccess =
    total === 0 &&
    auth.status !== "initializing" &&
    (remote.client ? remote.status === "success" : !auth.session);
  const loaded = [...local, ...cloud];
  const scope =
    source === "local" || (!auth.session && source === "all")
      ? "Neste dispositivo"
      : source === "cloud"
        ? "Na nuvem"
        : "Dispositivo e conta";
  const partial =
    source !== "local" &&
    auth.session &&
    (!remote.client || remote.nextCursor || remote.status !== "success");
  const counterScope = partial
    ? scope + " · Somente campeonatos carregados"
    : scope + " · Campeonatos carregados";
  const ongoing = loaded.filter((t) => t.status === "active").length,
    finished = loaded.filter((t) => t.status === "completed").length;
  return (
    <Shell
      storageLabel={
        source === "local"
          ? undefined
          : source === "cloud"
            ? "Filtro · Na nuvem"
            : "Cada campeonato indica onde está salvo."
      }
    >
      <Motion>
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            justifyContent: "space-between",
            alignItems: wide ? "center" : "flex-start",
            gap: 8,
            marginBottom: firstAccess ? 24 : 12,
          }}
        >
          <Text variant="caption" color={colors.muted}>
            Bom te ver por aqui, {identity.name}.
          </Text>
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: colors.primary,
              }}
            />
            <Text variant="label" color={colors.muted}>
              {identity.scope}
            </Text>
          </View>
        </View>
        {firstAccess ? (
          <View
            style={{
              flexDirection: wide ? "row" : "column",
              backgroundColor: colors.surfaceContrast,
              borderRadius: tokens.radius.hero,
              overflow: "hidden",
              padding: wide ? tokens.spacing.xxl : tokens.spacing.section,
              alignItems: wide ? "center" : undefined,
              minHeight: wide ? 350 : undefined,
            }}
          >
            <View style={{ flex: 1, gap: 18, zIndex: 1 }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <View
                  style={{
                    height: 2,
                    width: 22,
                    backgroundColor: colors.primary,
                  }}
                />
                <Text variant="label" color={colors.primary}>
                  A DISPUTA COMEÇA AQUI
                </Text>
              </View>
              <Text
                variant="display"
                color={colors.white}
                accessibilityRole="header"
                style={
                  wide
                    ? typography.hero.desktop
                    : tablet
                      ? typography.hero.tablet
                      : typography.hero.mobile
                }
              >
                Bora competir?
              </Text>
              <Text
                color={colors.inverseMuted}
                style={{
                  maxWidth: 400,
                  fontSize: wide ? 16 : 14,
                  lineHeight: 26,
                }}
              >
                Crie campeonatos, desafie seus amigos e descubra quem é o
                melhor.
              </Text>
              <View
                style={{
                  flexDirection: wide ? "row" : "column",
                  gap: 10,
                  alignItems: wide ? "center" : "flex-start",
                  marginTop: 6,
                }}
              >
                <Button
                  label="Criar campeonato"
                  size="large"
                  style={compact ? { alignSelf: "stretch" } : undefined}
                  icon="add"
                  onPress={() => router.push("/tournament/create")}
                />
                <Button
                  label="Entrar com código"
                  variant="inverse"
                  icon="enter-outline"
                  style={compact ? { alignSelf: "stretch" } : undefined}
                  onPress={() => router.push("/invite")}
                />
              </View>
            </View>
            {wide && (
              <View style={{ width: 380, alignItems: "center" }}>
                <BracketArtwork />
              </View>
            )}
          </View>
        ) : featured ? (
          <View style={{ gap: 10, marginBottom: compact ? 8 : 16 }}>
            <ResumeCard item={featured} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                label="Criar campeonato"
                variant="outline"
                onPress={() => router.push("/tournament/create")}
                style={{ flex: 1, paddingHorizontal: 6 }}
              />
              <Button
                label="Entrar com código"
                variant="outline"
                onPress={() => router.push("/invite")}
                style={{ flex: 1, paddingHorizontal: 6 }}
              />
            </View>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surfaceContrast,
              borderRadius: tokens.radius.hero,
              padding: 16,
              gap: 12,
              marginBottom: 20,
            }}
          >
            <Text
              variant="title"
              color={colors.white}
              accessibilityRole="header"
            >
              Próxima disputa?
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                label="Criar campeonato"
                onPress={() => router.push("/tournament/create")}
                style={{ flex: 1, paddingHorizontal: 8 }}
              />
              <Button
                label="Entrar com código"
                variant="inverse"
                onPress={() => router.push("/invite")}
                style={{ flex: 1, paddingHorizontal: 8 }}
              />
            </View>
          </View>
        )}
      </Motion>
      {firstAccess && (source !== "cloud" || remote.client) && (
        <HomeCounters
          scope={counterScope}
          total={loaded.length}
          ongoing={ongoing}
          finished={finished}
          wide={wide}
        />
      )}
      <View style={{ flexDirection: wide ? "row" : "column", gap: 28 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 16,
            }}
          >
            <Text
              variant="title"
              style={{
                flex: 1,
                fontSize: compact ? 22 : 28,
                lineHeight: compact ? 26 : 32,
              }}
            >
              Meus campeonatos
            </Text>
            {total > 0 && (
              <Button
                label="Ver todos"
                variant="ghost"
                style={{ paddingHorizontal: 8 }}
                onPress={() => router.navigate("/tournaments")}
              />
            )}
          </View>
          <View style={{ marginBottom: 16 }}>
            <TournamentOriginFilter value={source} onChange={setSource} />
          </View>
          {source !== "local" ? (
            <CloudListNotice compact onLocal={() => setSource("local")} />
          ) : null}
          {featured && local.length + cloud.length === 1 ? (
            <Text variant="caption" color={colors.muted}>
              O campeonato deste filtro está em destaque acima.
            </Text>
          ) : local.length + cloud.length > 0 ? (
            <TournamentGrid
              compact
              prioritizeActive
              limit={featured ? 2 : 3}
              tournaments={local.filter((t) => t !== featured?.tournament)}
              summaries={cloud.filter((t) => t !== featured?.summary)}
            />
          ) : (
            <TournamentListFeedback
              context="home"
              source={source}
              onClear={() => setSource("all")}
            />
          )}
        </View>
        {firstAccess && (
          <View style={{ width: wide ? 320 : undefined, gap: 20 }}>
            <Text variant="title" style={{ marginBottom: -2 }}>
              Da ideia ao pódio
            </Text>
            <Panel style={{ gap: 24 }}>
              {[
                {
                  n: "01",
                  title: "Escolha a disputa",
                  text: "Do futebol ao truco. A modalidade é sua.",
                },
                {
                  n: "02",
                  title: "Reúna os amigos",
                  text: "Adicione 4, 8 ou 16 participantes.",
                },
                {
                  n: "03",
                  title: "Que vença o melhor",
                  text: "Sorteie, registre os placares e celebre.",
                },
              ].map((item) => (
                <View key={item.n} style={{ flexDirection: "row", gap: 14 }}>
                  <Text
                    variant="title"
                    color={colors.primaryDark}
                    style={{ fontSize: 27 }}
                  >
                    {item.n}
                  </Text>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ fontFamily: fonts.semibold }}>
                      {item.title}
                    </Text>
                    <Text variant="caption" color={colors.muted}>
                      {item.text}
                    </Text>
                  </View>
                </View>
              ))}
            </Panel>
            <View
              style={{ flexDirection: "row", gap: 10, paddingHorizontal: 4 }}
            >
              <Icon name="phone-portrait-outline" color={colors.muted} />
              <Text variant="caption" color={colors.muted} style={{ flex: 1 }}>
                Escolha onde salvar ao criar: neste dispositivo ou na sua conta.
                Os campeonatos locais não são enviados automaticamente.
              </Text>
            </View>
          </View>
        )}
      </View>
      {!firstAccess && loaded.length > 0 && (
        <HomeCounters
          scope={counterScope}
          total={loaded.length}
          ongoing={ongoing}
          finished={finished}
          wide={wide}
        />
      )}
      <View
        style={{
          marginTop: 36,
          paddingTop: 24,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          gap: 16,
        }}
      >
        <Text variant="label" color={colors.muted}>
          Qualquer jogo. A mesma vontade de ganhar.
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 24 }}>
          {[
            { name: "Futebol", icon: "football-outline" as const },
            { name: "Videogame", icon: "game-controller-outline" as const },
            { name: "Basquete", icon: "basketball-outline" as const },
            { name: "Truco", icon: "copy-outline" as const },
            { name: "Xadrez", icon: "extension-puzzle-outline" as const },
            { name: "E muito mais", icon: "add-outline" as const },
          ].map((item) => (
            <Pressable
              key={item.name}
              accessibilityRole="button"
              accessibilityLabel={`Criar campeonato de ${item.name}`}
              onPress={() => {
                useAppStore.getState().updateDraft({
                  modality: item.name === "E muito mais" ? "Outro" : item.name,
                });
                router.push("/tournament/create");
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                minHeight: 44,
              }}
            >
              <Icon name={item.icon} size={20} color={colors.muted} />
              <Text variant="caption" color={colors.muted}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Shell>
  );
}
