import React from "react";
import { View, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { Tournament } from "../features/tournaments/domain/types";
import { participantLabel } from "../features/tournaments/domain/labels";
import { useMotionProgress } from "../hooks/useMotionProgress";
import { motion } from "../theme/motion";
import { colors, tokens } from "../theme/tokens";
import { Icon, Text } from "./ui";

export function MatchWinnerFeedback({
  tournament,
  matchId,
  phase,
  reduced,
}: {
  tournament: Tournament;
  matchId: string;
  phase: string;
  reduced: boolean;
}) {
  const match = tournament.matches.find((m) => m.id === matchId)!;
  const winner = participantLabel(tournament, match.winnerId);
  const next = tournament.matches.find((m) => m.id === match.nextMatchId);
  const pulse = useMotionProgress({
    from: 1,
    value: phase === "winner" ? 1.015 : 1,
    duration: motion.feedback.winner,
    reduced: reduced || phase === "idle",
  });
  const line = useMotionProgress({
    from: 1,
    value: phase === "winner" ? 0 : 1,
    duration: phase === "winner" ? 0 : motion.feedback.progression,
    reduced: reduced || phase === "idle",
  });
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.get() }],
  }));
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: line.get() }],
  }));
  return (
    <Animated.View
      testID="match-winner-feedback"
      aria-valuetext={phase}
      style={[s.card, pulseStyle]}
    >
      <View style={s.header}>
        <Icon name="checkmark-circle" size={28} color={colors.primary} />
        <Text variant="label" color={colors.inverseMuted} style={{ flex: 1 }}>
          RESULTADO CONFIRMADO
        </Text>
      </View>
      <Text
        variant="title"
        color={colors.white}
        accessibilityLiveRegion="polite"
      >
        {`${winner} venceu${match.score1 === match.score2 ? " no desempate" : ""}.`}
      </Text>
      <Text
        variant="display"
        color={colors.primary}
        style={{
          fontSize:
            Math.max(String(match.score1).length, String(match.score2).length) >
            4
              ? 28
              : 36,
          lineHeight: 42,
          fontVariant: ["tabular-nums"],
        }}
      >
        {match.score1} × {match.score2}
      </Text>
      <View style={s.rail}>
        <Animated.View style={[s.line, lineStyle]} />
      </View>
      <View style={s.header}>
        <Icon name="arrow-forward" color={colors.primary} size={20} />
        <Text color={colors.white} style={{ flex: 1 }}>
          {next
            ? `Avança para: ${tournament.rounds[next.roundIndex]?.label}.`
            : "Disputa concluída."}
        </Text>
      </View>
    </Animated.View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContrast,
    borderRadius: tokens.radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: 20,
    gap: 12,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  rail: {
    height: 2,
    backgroundColor: colors.inverseBorder,
    overflow: "hidden",
  },
  line: { height: 2, backgroundColor: colors.primary },
});
