/** النمط السحري: حالة المباراة، جدول النجوم، ومربعات ظهورها */
import type { Color, MagicState, Move, Piece, PieceType } from "./types";

export type StarType = "blue" | "green" | "gold";
export interface Star { type: StarType; square: string; bornPly: number; expiresAt: number; }

export interface MagicMatch extends MagicState {
  BlueStarSpawned: boolean; GreenStarSpawned: boolean; GoldStarSpawned: boolean;
  BlueStarCollected: boolean; GreenStarCollected: boolean; GoldStarCollected: boolean;
  BlueStarUsed: boolean; GreenStarUsed: boolean; GoldStarUsed: boolean;
  activeStar: Star | null;
  blueAt: number; greenAt: number; goldAt: number;
  promotionCounts: Record<Color, number>;
  promotedPieces: Record<Color, Partial<Record<PieceType, number>>>;
  waitingPawns: Record<Color, string | null>;
  extraTurnColor: Color | null;
}

const noPromotions = (): Partial<Record<PieceType, number>> => ({ q: 0, r: 0, b: 0, n: 0 });
const randomInt = (min: number, count: number): number => min + Math.floor(Math.random() * count);

export function createMagicState(): MagicMatch {
  return {
    BlueStarSpawned: false, GreenStarSpawned: false, GoldStarSpawned: false,
    BlueStarCollected: false, GreenStarCollected: false, GoldStarCollected: false,
    BlueStarUsed: false, GreenStarUsed: false, GoldStarUsed: false,
    activeStar: null,
    blueAt: randomInt(7, 7), greenAt: randomInt(12, 9), goldAt: randomInt(18, 9),
    promotionCounts: { w: 0, b: 0 },
    promotedPieces: { w: noPromotions(), b: noPromotions() },
    waitingPawns: { w: null, b: null },
    extraTurnColor: null,
  };
}

export type StarEvent =
  | { kind: "expire"; type: StarType }
  | { kind: "warn"; type: StarType }
  | { kind: "spawn"; type: StarType };

const ORDER = [
  ["blue", "BlueStarSpawned", "blueAt"],
  ["green", "GreenStarSpawned", "greenAt"],
  ["gold", "GoldStarSpawned", "goldAt"],
] as const;

/** ما الذي يحدث للنجوم في هذه النقلة؟ */
export function starEvents(state: MagicMatch, ply: number): StarEvent[] {
  const active = state.activeStar;
  if (active) return ply >= (active.expiresAt || Infinity) ? [{ kind: "expire", type: active.type }] : [];
  const events: StarEvent[] = [];
  for (const [type, spawned, at] of ORDER) {
    if (!state[spawned] && ply === state[at] - 1) events.push({ kind: "warn", type });
  }
  const due = ORDER.find(([, spawned, at]) => !state[spawned] && ply >= state[at]);
  if (due) events.push({ kind: "spawn", type: due[0] });
  return events;
}

const FILES = "abcdefgh";

/** مربعات فارغة يمكن الوصول إليها وبعيدة عن الملكين بأكثر من خطوة */
export function starSquares(moves: Move[], board: (Piece | null)[][], get: (square: string) => unknown): string[] {
  const kings: [file: number, rank: number][] = [];
  board.forEach((row, r) => row.forEach((p, f) => { if (p && p.type === "k") kings.push([f, 7 - r]); }));
  const squares = moves
    .map((m) => m.to)
    .filter((to) => {
      if (get(to)) return false;
      const f = FILES.indexOf(to[0]!);
      const r = Number(to[1]) - 1;
      return kings.every(([kf, kr]) => Math.max(Math.abs(f - kf), Math.abs(r - kr)) > 1);
    });
  return [...new Set(squares)];
}
