import React, { useState } from "react";
import { View } from "react-native";
import type { Tournament } from "../features/tournaments/domain/types";
import { TournamentCard } from "./tournament";
import { Motion } from "./Motion";
import { tokens } from "../theme/tokens";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import type { TournamentSummary } from "../features/tournaments/remote/client";

// Measure the actual container: the Home sidebar and tablet gutters matter.
export function TournamentGrid({
  tournaments,
  maxColumns = 3,
  summaries = [],
  limit,
  compact = false,
  prioritizeActive = false,
}: {
  tournaments: Tournament[];
  maxColumns?: number;
  summaries?: TournamentSummary[];
  limit?: number;
  compact?: boolean;
  prioritizeActive?: boolean;
}) {
  const [width, setWidth] = useState(0),
    { tablet } = useResponsiveLayout();
  const gap = compact ? tokens.spacing.md : tokens.spacing.section;
  const columns = tablet
    ? Math.min(maxColumns, Math.max(1, Math.floor((width + gap) / (320 + gap))))
    : 1;
  const items = tournamentItems(tournaments, summaries, prioritizeActive);
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: "row", flexWrap: "wrap", gap }}
    >
      {items.slice(0, limit).map((item, i) => (
        <View
          key={item.key}
          style={{
            width:
              columns === 1 ? "100%" : (width - gap * (columns - 1)) / columns,
          }}
        >
          <Motion
            delay={Math.min(i, 4) * tokens.motion.stagger}
            style={{ flex: 1 }}
          >
            <TournamentCard
              tournament={item.tournament}
              summary={item.summary}
              compact={compact}
            />
          </Motion>
        </View>
      ))}
    </View>
  );
}

export function tournamentItems(
  tournaments: Tournament[],
  summaries: TournamentSummary[],
  prioritizeActive: boolean,
) {
  const items = [
    ...tournaments.map((t) => ({
      key: `local:${t.id}`,
      tournament: t,
      summary: undefined as TournamentSummary | undefined,
    })),
    ...summaries.map((t) => ({
      key: `cloud:${t.tournamentId}`,
      tournament: undefined as Tournament | undefined,
      summary: t,
    })),
  ];
  if (prioritizeActive) {
    const priority = { active: 0, draft: 1, completed: 2 };
    items.sort((a, b) => {
      const first = (a.tournament ?? a.summary)!,
        second = (b.tournament ?? b.summary)!;
      const firstDate =
        a.summary?.updatedAt ?? a.tournament?.startedAt ?? first.createdAt;
      const secondDate =
        b.summary?.updatedAt ?? b.tournament?.startedAt ?? second.createdAt;
      return (
        priority[first.status] - priority[second.status] ||
        (Date.parse(secondDate) || 0) - (Date.parse(firstDate) || 0)
      );
    });
  }
  return items;
}
