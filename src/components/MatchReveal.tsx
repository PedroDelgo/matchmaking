import React, { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type {
  Participant,
  Tournament,
} from "../features/tournaments/domain/types";
import { useCompetitionSequence } from "../hooks/useCompetitionSequence";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { getDrawSequence, motion, sequenceDuration } from "../theme/motion";
import { colors, tokens } from "../theme/tokens";
import { Avatar, Text } from "./ui";

function Contender({
  participant,
  index,
  reverse,
  forming,
  compact,
  reduced,
}: {
  participant?: Participant;
  index: number;
  reverse?: boolean;
  forming: boolean;
  compact: boolean;
  reduced: boolean;
}) {
  const entry = useMotionProgress({
    delay: index * (compact ? 12 : 24),
    duration: 220,
    reduced,
  });
  const position = useMotionProgress({
    value: forming ? 1 : 0,
    duration: motion.draw.shuffling,
    reduced,
    easing: motion.easing.standard,
  });
  const style = useAnimatedStyle(() => ({
    opacity: entry.get(),
    transform: [
      { translateX: (1 - position.get()) * (reverse ? 16 : -16) },
      {
        translateY:
          (1 - entry.get()) * 16 + (1 - position.get()) * (reverse ? 6 : -6),
      },
      { scale: 0.96 + position.get() * 0.04 },
    ],
  }));
  return (
    <Animated.View
      accessible
      accessibilityLabel={`Participante ${index + 1}: ${participant?.displayName ?? "Indisponível"}`}
      style={[
        s.contender,
        compact
          ? {
              flex: 0,
              minHeight: 24,
              width: "100%",
              flexDirection: "row",
              padding: 0,
            }
          : { padding: 8 },
        style,
      ]}
    >
      <Avatar name={participant?.displayName ?? "?"} size={compact ? 24 : 36} />
      <Text
        color={colors.white}
        numberOfLines={2}
        style={{
          textAlign: compact ? "left" : "center",
          flex: compact ? 1 : undefined,
          fontSize: compact ? 12 : 14,
          lineHeight: compact ? 16 : 21,
        }}
      >
        {participant?.displayName ?? "Participante indisponível"}
      </Text>
    </Animated.View>
  );
}

function MatchPair({
  first,
  second,
  index,
  forming,
  revealed,
  compact,
  reduced,
}: {
  first?: Participant;
  second?: Participant;
  index: number;
  forming: boolean;
  revealed: boolean;
  compact: boolean;
  reduced: boolean;
}) {
  const surface = useMotionProgress({
    value: revealed ? 1 : 0,
    delay: index * motion.stagger.pair,
    duration: motion.duration.transition,
    reduced,
  });
  const surfaceStyle = useAnimatedStyle(() => ({
    opacity: surface.get(),
    transform: [{ scale: 0.96 + surface.get() * 0.04 }],
  }));
  const lineStyle = useAnimatedStyle(() => ({
    opacity: surface.get(),
    transform: compact
      ? [{ scaleY: surface.get() }]
      : [{ scaleX: surface.get() }],
  }));
  return (
    <View
      testID={`revealed-match-${index}`}
      style={[s.match, { padding: compact ? 8 : 12 }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[s.matchSurface, surfaceStyle]}
      />
      <Animated.View style={surfaceStyle}>
        <Text
          variant="label"
          color={colors.inverseMuted}
          style={{ fontSize: compact ? 9 : 11, textAlign: "center" }}
        >
          CONFRONTO {String(index + 1).padStart(2, "0")}
        </Text>
      </Animated.View>
      <View style={[s.pair, compact && { flexDirection: "column" }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            s.connector,
            compact
              ? {
                  top: "15%",
                  bottom: undefined,
                  left: 12,
                  right: undefined,
                  width: 2,
                  height: "70%",
                }
              : { top: 26 },
            lineStyle,
          ]}
        />
        <Contender
          participant={first}
          index={index * 2}
          forming={forming}
          compact={compact}
          reduced={reduced}
        />
        <Animated.View style={surfaceStyle}>
          <Text
            variant="title"
            color={colors.primary}
            style={{
              fontSize: compact ? 16 : 24,
              lineHeight: compact ? 18 : 28,
              backgroundColor: colors.surfaceDark,
            }}
          >
            VS
          </Text>
        </Animated.View>
        <Contender
          participant={second}
          index={index * 2 + 1}
          reverse
          forming={forming}
          compact={compact}
          reduced={reduced}
        />
      </View>
    </View>
  );
}

/** All identities/pairs come from the confirmed draw. No randomization or commands. */
export function MatchReveal({
  tournament,
  reduced,
  ready = true,
  onComplete,
}: {
  tournament: Tournament;
  reduced: boolean;
  ready?: boolean;
  onComplete: () => void;
}) {
  const [snapshot] = useState(tournament);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const steps = getDrawSequence(snapshot.capacity);
  const sequence = useCompetitionSequence({
    runKey: snapshot.id,
    steps,
    reduced,
    ready,
    onComplete,
  });
  const showingMatches = ["revealing", "holding", "completed"].includes(
    sequence.phase,
  );
  const forming = sequence.phase !== "idle" && sequence.phase !== "preparing";
  const matches = snapshot.matches
    .filter((match) => match.roundIndex === 0)
    .sort((a, b) => a.positionIndex - b.positionIndex);
  const compact =
    snapshot.capacity === 16 &&
    width < tokens.breakpoints.tablet &&
    fontScale < 1.6;
  const twoColumns =
    fontScale < 1.6 && (compact || width >= tokens.breakpoints.tablet);
  const progress = useMotionProgress({
    value: ready ? 1 : 0,
    duration: sequenceDuration(steps),
    reduced,
    easing: motion.easing.standard,
  });
  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }));
  const title = showingMatches
    ? "O DESTINO DA DISPUTA."
    : sequence.phase === "shuffling"
      ? "TODO MUNDO NO JOGO."
      : "OS CONFRONTOS ESTÃO CHEGANDO";
  return (
    <Modal
      visible
      animationType={reduced ? "none" : "fade"}
      onRequestClose={sequence.cancel}
    >
      <View
        testID="match-reveal"
        aria-valuetext={sequence.phase}
        style={s.screen}
      >
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={s.diagonal}
        />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingTop: 20 + insets.top,
            paddingBottom: 20 + insets.bottom,
            paddingLeft: 20 + insets.left,
            paddingRight: 20 + insets.right,
          }}
        >
          <View style={s.content}>
            <View style={s.kicker}>
              <View style={s.rule} />
              <Text variant="label" color={colors.primary}>
                SORTEIO OFICIAL / {String(snapshot.capacity).padStart(2, "0")}{" "}
                JOGADORES
              </Text>
            </View>
            <Text
              variant="display"
              color={colors.white}
              accessibilityLiveRegion="polite"
              style={{
                fontSize: compact ? 32 : width < 360 ? 36 : 46,
                lineHeight: compact ? 34 : width < 360 ? 38 : 48,
                maxWidth: 680,
              }}
            >
              {title}
            </Text>
            <Text color={colors.inverseMuted}>{snapshot.name}</Text>
            <View
              testID={
                showingMatches ? "match-reveal-pairs" : "match-reveal-entrants"
              }
              style={s.matches}
            >
              {matches.map((match, index) => (
                <View
                  key={match.id}
                  style={{ width: twoColumns ? "48%" : "100%" }}
                >
                  <MatchPair
                    first={snapshot.participants.find(
                      (p) => p.id === match.participant1Id,
                    )}
                    second={snapshot.participants.find(
                      (p) => p.id === match.participant2Id,
                    )}
                    index={index}
                    compact={compact}
                    forming={forming}
                    revealed={showingMatches}
                    reduced={reduced}
                  />
                </View>
              ))}
            </View>
            <View style={{ gap: 12 }}>
              <View style={s.progressTrack}>
                <Animated.View style={[s.progress, progressStyle]} />
              </View>
              <Text variant="label" color={colors.inverseMuted}>
                {showingMatches
                  ? "Confrontos definidos"
                  : forming
                    ? "Os participantes encontram seus rivais"
                    : "A disputa vai começar"}
              </Text>
              {showingMatches && (
                <Text variant="caption" color={colors.primary}>
                  PRIMEIRA RODADA · {snapshot.rounds[0]?.label}
                </Text>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surfaceContrast,
    overflow: "hidden",
  },
  diagonal: {
    position: "absolute",
    top: -100,
    bottom: -100,
    right: -100,
    width: "40%",
    backgroundColor: colors.primary,
    opacity: 0.06,
    transform: [{ skewX: "-12deg" }],
  },
  content: { alignSelf: "center", width: "100%", maxWidth: 920, gap: 16 },
  kicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  rule: { width: 28, height: 3, backgroundColor: colors.primary },
  matches: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 8,
  },
  match: { position: "relative", gap: 6 },
  matchSurface: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: tokens.radius.md,
    backgroundColor: colors.surfaceDark,
    borderWidth: 1,
    borderColor: colors.inverseBorder,
    borderTopWidth: 2,
    borderTopColor: colors.primary,
  },
  pair: { flexDirection: "row", alignItems: "center", gap: 4 },
  contender: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  connector: {
    position: "absolute",
    left: "20%",
    right: "20%",
    height: 2,
    backgroundColor: colors.primary,
  },
  progressTrack: {
    height: 3,
    backgroundColor: colors.inverseBorder,
    overflow: "hidden",
  },
  progress: { height: 3, width: "100%", backgroundColor: colors.primary },
});
