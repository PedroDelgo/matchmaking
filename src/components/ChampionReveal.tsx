import React, { type ReactNode, useCallback, useEffect, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Icon, Text } from "./ui";
import { ChampionGraphics } from "./ChampionGraphics";
import { usePresentationReady } from "../features/brand/PresentationContext";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { useCompetitionSequence } from "../hooks/useCompetitionSequence";
import { useMotionPreference } from "../hooks/useReducedMotion";
import { championSequence, motion, sequenceDuration } from "../theme/motion";
import { colors, tokens } from "../theme/tokens";
import type { RankingEntry } from "../features/tournaments/domain/types";

export interface ChampionFinalResult {
  name1: string;
  name2: string;
  score1: number;
  score2: number;
}

const confettiCount = 24;
const confettiEndY = 900;
const confettiFadeDistance = 180;
const celebrationStartsAt = sequenceDuration(
  championSequence.slice(
    0,
    championSequence.findIndex((step) => step.phase === "celebrating"),
  ),
);

function Confetti({ index }: { index: number }) {
  const y = useSharedValue(-50),
    spin = useSharedValue(0);
  useEffect(() => {
    y.set(
      withDelay(
        celebrationStartsAt + index * 30,
        withTiming(confettiEndY, {
          duration: 1600 + index * 20,
          easing: motion.easing.exit,
        }),
      ),
    );
    spin.set(
      withDelay(
        celebrationStartsAt,
        withTiming(index % 2 === 0 ? 240 : -240, {
          duration: motion.duration.competition * 2,
        }),
      ),
    );
    return () => {
      cancelAnimation(y);
      cancelAnimation(spin);
    };
  }, [index, y, spin]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(
      0,
      Math.min(0.8, (confettiEndY - y.get()) / confettiFadeDistance),
    ),
    transform: [{ translateY: y.get() }, { rotate: `${spin.get()}deg` }],
  }));
  return (
    <Animated.View
      testID={`champion-particle-${index}`}
      style={[
        {
          position: "absolute",
          top: 0,
          left: `${(index * 37) % 100}%`,
          width: index % 2 === 0 ? 3 : 18,
          height: index % 2 === 0 ? 6 : 2,
          backgroundColor: index % 3 === 0 ? colors.white : colors.primary,
        },
        style,
      ]}
    />
  );
}

function RevealContent({
  animate,
  children,
}: {
  animate: boolean;
  children: ReactNode;
}) {
  const progress = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate)
      progress.set(
        withTiming(1, {
          duration: motion.duration.competition,
          easing: motion.easing.enter,
        }),
      );
    else {
      cancelAnimation(progress);
      progress.set(1);
    }
    return () => cancelAnimation(progress);
  }, [animate, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * motion.distance.enter }],
  }));
  return (
    <Animated.View
      style={[{ width: "100%", alignItems: "center", gap: 10 }, style]}
    >
      {children}
    </Animated.View>
  );
}

function Trophy({ animate }: { animate: boolean }) {
  const progress = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate)
      progress.set(
        withTiming(1, {
          duration: motion.duration.competition,
          easing: motion.easing.impact,
        }),
      );
    else {
      cancelAnimation(progress);
      progress.set(1);
    }
    return () => cancelAnimation(progress);
  }, [animate, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [
      {
        scale: motion.scale.impact + (1 - motion.scale.impact) * progress.get(),
      },
      { rotate: `${-6 * (1 - progress.get())}deg` },
    ],
  }));
  return (
    <Animated.View
      testID="champion-trophy"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: 104,
          height: 104,
          backgroundColor: colors.primary,
          borderRadius: tokens.radius.md,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Icon name="trophy-outline" size={72} />
    </Animated.View>
  );
}

function StatisticReveal({
  visible,
  quiet,
  delay = 0,
  children,
}: {
  visible: boolean;
  quiet: boolean;
  delay?: number;
  children: ReactNode;
}) {
  const progress = useMotionProgress({
    value: visible ? 1 : 0,
    delay,
    reduced: quiet,
  });
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * motion.distance.enter }],
  }));
  return (
    <Animated.View
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      aria-hidden={!visible}
      style={[{ width: "100%", maxWidth: 560 }, style]}
    >
      {children}
    </Animated.View>
  );
}

export function ChampionReveal({
  runKey,
  championName,
  tournamentName,
  modality,
  entry,
  path,
  finalResult,
  actions,
  skipPresentation = false,
  onPresented,
}: {
  runKey: string;
  championName: string;
  tournamentName: string;
  modality: string;
  entry: RankingEntry;
  path: {
    id: string;
    round: string;
    opponent: string;
    scoreFor: number;
    scoreAgainst: number;
  }[];
  finalResult: ChampionFinalResult | null;
  actions: ReactNode;
  skipPresentation?: boolean;
  onPresented?: (key: string) => boolean | void;
}) {
  const { reduced, ready: preferenceReady } = useMotionPreference();
  const presentationReady = usePresentationReady();
  const [focused, setFocused] = useState(false);
  const ready = preferenceReady && presentationReady && focused;
  const [alreadyPresented] = useState(skipPresentation);
  const [claimed, setClaimed] = useState<boolean | null>(null);
  const quiet = reduced || alreadyPresented || claimed === false;
  useEffect(() => {
    if (!ready || claimed !== null) return;
    let current = true;
    // Claim after commit, using the live session history rather than a value
    // captured when an unfocused route was prefetched. Unmount/blur cancels it.
    void Promise.resolve().then(() => {
      if (current) setClaimed(onPresented?.(runKey) !== false);
    });
    return () => {
      current = false;
    };
  }, [ready, claimed, runKey, onPresented]);
  const { phase, cancel } = useCompetitionSequence({
    runKey,
    steps: championSequence,
    reduced: quiet,
    ready: ready && claimed !== null,
  });
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        cancel();
      };
    }, [cancel]),
  );
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= tokens.breakpoints.tablet && fontScale < 1.6;
  const largeText = fontScale >= 1.6;
  const stackedStatistics = largeText || width < 360;
  const terminal = ["completed", "skipped", "cancelled"].includes(phase);
  const running = ready && !quiet && !terminal && phase !== "idle";
  const revealed =
    (ready && quiet) || terminal || !["idle", "preparing"].includes(phase);
  const trophyVisible =
    (ready && quiet) ||
    terminal ||
    ["trophy", "celebrating", "statistics"].includes(phase);
  const statisticsVisible =
    (ready && quiet) || terminal || phase === "statistics";

  return (
    <View
      testID="champion-reveal"
      aria-valuetext={phase}
      style={{
        backgroundColor: colors.surfaceContrast,
        borderRadius: tokens.radius.hero,
        overflow: "hidden",
        padding: wide ? tokens.spacing.xxl : tokens.spacing.lg,
        alignItems: "center",
        gap: tokens.spacing.lg,
      }}
    >
      <ChampionGraphics running={running} active={revealed} />
      {running && (
        <View
          testID="champion-confetti"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
        >
          {Array.from({ length: confettiCount }, (_, i) => (
            <Confetti key={i} index={i} />
          ))}
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          width: "100%",
        }}
      >
        <View
          style={{
            width: 26,
            height: 4,
            backgroundColor: colors.primary,
            transform: [{ skewX: "-18deg" }],
          }}
        />
        <Text variant="label" color={colors.inverseMuted} style={{ flex: 1 }}>
          RESULTADO OFICIAL
        </Text>
      </View>
      <View
        style={{
          alignItems: "center",
          gap: 20,
          minHeight: 306,
          width: "100%",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            minHeight: 104,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {trophyVisible ? (
            <Trophy animate={running} />
          ) : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ gap: 8, transform: [{ skewX: "-18deg" }] }}
            >
              <View
                style={{
                  width: 88,
                  height: 12,
                  backgroundColor: colors.primary,
                }}
              />
              <View
                style={{
                  width: 56,
                  height: 12,
                  backgroundColor: colors.white,
                  marginLeft: 32,
                }}
              />
            </View>
          )}
        </View>
        {revealed ? (
          <RevealContent animate={running}>
            <Text
              variant="display"
              color={colors.white}
              style={{
                fontSize: wide ? 88 : 64,
                lineHeight: wide ? 92 : 70,
                textAlign: "center",
                maxWidth: "100%",
                textTransform: "uppercase",
              }}
            >
              Campeão!
            </Text>
            <Text
              variant="display"
              color={colors.white}
              accessibilityLiveRegion="polite"
              style={{
                fontSize: wide ? 72 : 50,
                lineHeight: wide ? 78 : 56,
                textAlign: "center",
                width: "100%",
              }}
            >
              {championName}
            </Text>
          </RevealContent>
        ) : (
          <View style={{ gap: 10, alignItems: "center" }}>
            <Text
              variant="display"
              color={colors.white}
              style={{
                fontSize: wide ? 58 : 42,
                lineHeight: wide ? 64 : 48,
                textAlign: "center",
              }}
            >
              A disputa tem um nome no topo.
            </Text>
            <Text color={colors.inverseMuted}>Resultado confirmado.</Text>
          </View>
        )}
        <Text color={colors.inverseMuted} style={{ textAlign: "center" }}>
          {tournamentName} · {modality}
        </Text>
      </View>
      {revealed && (
        <>
          {finalResult !== null && (
            <View
              testID="champion-final-result"
              style={{
                backgroundColor: colors.inverseSurface,
                padding: tokens.spacing.lg,
                borderRadius: tokens.radius.md,
                gap: 12,
                width: "100%",
                maxWidth: 560,
              }}
            >
              <Text
                variant="label"
                color={colors.inverseMuted}
                style={{ textAlign: "center" }}
              >
                RESULTADO DA FINAL
              </Text>
              <Text
                variant="display"
                color={colors.white}
                accessibilityLabel={`Placar da final: ${finalResult.name1} ${finalResult.score1}, ${finalResult.name2} ${finalResult.score2}`}
                style={{
                  fontSize: largeText
                    ? 24
                    : String(finalResult.score1).length > 5 ||
                        String(finalResult.score2).length > 5
                      ? 32
                      : 44,
                  lineHeight: 50,
                  textAlign: "center",
                }}
              >
                {`${finalResult.score1} × ${finalResult.score2}`}
              </Text>
              <View
                style={{ flexDirection: largeText ? "column" : "row", gap: 16 }}
              >
                {[finalResult.name1, finalResult.name2].map((name, index) => (
                  <Text
                    key={index}
                    color={colors.white}
                    style={{
                      flex: largeText ? undefined : 1,
                      minWidth: 0,
                      textAlign: "center",
                    }}
                  >
                    {name}
                  </Text>
                ))}
              </View>
              {finalResult.score1 === finalResult.score2 && (
                <Text
                  variant="caption"
                  color={colors.inverseMuted}
                  style={{ textAlign: "center" }}
                >
                  {`Desempate vencido por ${championName}.`}
                </Text>
              )}
            </View>
          )}
          <View
            testID="champion-statistics"
            style={{
              flexDirection: stackedStatistics ? "column" : "row",
              flexWrap: "wrap",
              gap: 16,
              paddingVertical: 20,
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: colors.inverseBorder,
              width: "100%",
              maxWidth: 560,
              justifyContent: "center",
            }}
          >
            {[
              { n: entry.wins, label: "Vitórias" },
              { n: entry.pointsFor, label: "Pontos" },
              {
                n: `${Math.round(entry.winRate * 100)}%`,
                label: "Aproveitamento",
              },
            ].map((item, index) => (
              <View
                key={item.label}
                style={{
                  alignItems: "center",
                  gap: 4,
                  minWidth: 0,
                  width: stackedStatistics ? "100%" : undefined,
                  flex: stackedStatistics
                    ? undefined
                    : width < 400 && index === 2
                      ? 1.5
                      : 1,
                }}
              >
                <StatisticReveal
                  visible={statisticsVisible}
                  quiet={quiet}
                  delay={index * motion.stagger.item}
                >
                  <Text
                    variant="title"
                    color={colors.white}
                    style={{
                      fontSize: String(item.n).length > 6 ? 24 : 32,
                      lineHeight: 40,
                      textAlign: "center",
                    }}
                  >
                    {item.n}
                  </Text>
                  <Text
                    variant="caption"
                    color={colors.inverseMuted}
                    style={{ textAlign: "center" }}
                  >
                    {item.label}
                  </Text>
                </StatisticReveal>
              </View>
            ))}
          </View>
          <StatisticReveal
            visible={statisticsVisible}
            quiet={quiet}
            delay={motion.stagger.item * 3}
          >
            <View
              testID="champion-path"
              style={{
                width: "100%",
                maxWidth: 560,
                gap: 14,
                paddingVertical: 12,
              }}
            >
              <Text variant="label" color={colors.primary}>
                CAMINHO ATÉ O TÍTULO · {path.length} CONFRONTOS
              </Text>
              {path.map((match) => (
                <View
                  key={match.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.inverseBorder,
                    paddingBottom: 12,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Text variant="caption" color={colors.inverseMuted}>
                      {match.round}
                    </Text>
                    <Text color={colors.white}>vs. {match.opponent}</Text>
                  </View>
                  <Text
                    variant="title"
                    color={colors.white}
                    style={{ fontSize: 26, fontVariant: ["tabular-nums"] }}
                  >
                    {match.scoreFor}–{match.scoreAgainst}
                  </Text>
                </View>
              ))}
            </View>
          </StatisticReveal>
          <Text
            color={colors.inverseMuted}
            style={{ textAlign: "center", maxWidth: 420 }}
          >
            A disputa acaba. A história fica. Até o próximo campeonato!
          </Text>
        </>
      )}
      <View style={{ gap: 12, width: "100%", maxWidth: 360 }}>{actions}</View>
    </View>
  );
}
