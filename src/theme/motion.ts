import { Easing } from "react-native-reanimated";

// Quiet feedback for frequent actions; expressive movement belongs to competition.
export const motion = {
  duration: {
    micro: 160,
    selection: 200,
    transition: 320,
    competition: 700,
    celebration: 4800,
  },
  easing: {
    enter: Easing.out(Easing.cubic),
    exit: Easing.in(Easing.quad),
    standard: Easing.inOut(Easing.cubic),
    impact: Easing.out(Easing.exp),
  },
  spring: {
    snappy: { damping: 22, stiffness: 260, mass: 0.7, overshootClamping: true },
    impact: { damping: 18, stiffness: 220, mass: 0.8, overshootClamping: true },
  },
  distance: { micro: 4, enter: 16, shuffle: 24, confrontation: 48 },
  scale: { pressed: 0.98, selected: 1.025, impact: 0.92 },
  opacity: { hidden: 0, visible: 1, subtle: 0.6 },
  intensity: { quiet: 0.35, competition: 1 },
  stagger: { item: 60, pair: 90, accent: 24 },
  brand: {
    anticipation: 300,
    approach: 900,
    impact: 400,
    logo: 1000,
    exit: 400,
  },
  cinematic: {
    transition: 500,
    startupTimeout: 4000,
    playbackTimeout: 9000,
    applicationTimeout: 2500,
    transitionGrace: 120,
    finalSurfaceAt: 2.8,
  },
  feedback: { winner: 460, progression: 520, score: 240 },
  champion: {
    preparing: 600,
    revealing: 600,
    trophy: 600,
    celebrating: 1800,
    statistics: 1200,
    sweep: 2200,
  },
  draw: {
    preparing: 550,
    shuffling: 1050,
    reveal4: 1800,
    reveal8: 2050,
    reveal16: 2400,
    settle: 400,
  },
} as const;

export type SequenceStep = Readonly<{ phase: string; duration: number }>;
export const sequenceDuration = (steps: readonly SequenceStep[]) =>
  steps.reduce((total, step) => total + step.duration, 0);

export const brandSequence: readonly SequenceStep[] = [
  { phase: "anticipation", duration: motion.brand.anticipation },
  { phase: "approach", duration: motion.brand.approach },
  { phase: "impact", duration: motion.brand.impact },
  { phase: "logo", duration: motion.brand.logo },
  { phase: "exit", duration: motion.brand.exit },
];
const drawSequences = {
  4: buildDraw(motion.draw.reveal4),
  8: buildDraw(motion.draw.reveal8),
  16: buildDraw(motion.draw.reveal16),
};
function buildDraw(reveal: number): readonly SequenceStep[] {
  return [
    { phase: "preparing", duration: motion.draw.preparing },
    { phase: "shuffling", duration: motion.draw.shuffling },
    { phase: "revealing", duration: reveal },
    { phase: "holding", duration: motion.draw.settle },
  ];
}
export const getDrawSequence = (capacity: 4 | 8 | 16) =>
  drawSequences[capacity];
export const championSequence: readonly SequenceStep[] = [
  { phase: "preparing", duration: motion.champion.preparing },
  { phase: "revealing", duration: motion.champion.revealing },
  { phase: "trophy", duration: motion.champion.trophy },
  { phase: "celebrating", duration: motion.champion.celebrating },
  { phase: "statistics", duration: motion.champion.statistics },
];
export const matchWinnerSequence: readonly SequenceStep[] = [
  { phase: "winner", duration: motion.feedback.winner },
  { phase: "advancing", duration: motion.feedback.progression },
];
