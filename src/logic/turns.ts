/** التراجع عن النقلة وحركة النجمة الزرقاء */
import type { Color, Move, Piece } from "./types";

/** كم نصف نقلة نتراجع: لاعبان محليان 1، ضد الكمبيوتر 2 */
export function undoPlies(local: boolean, historyLength: number): number {
  if (local) return 1;
  return Math.min(2, historyLength);
}

/** آخر لقطة قبل دور اللاعب (نلغي ردّ الخصم ثم نقلتنا) */
export function popUndoSnapshot<T>(stack: T[]): T {
  let target = stack.pop()!;
  if (stack.length) target = stack.pop()!;
  return target;
}

export interface ProbeBoard {
  board(): (Piece | null)[][];
  moves(options: { square: string; verbose: true }): Move[];
  move(move: { from: string; to: string }): unknown;
  fen(): string;
}

const FILES = "abcdefgh";

/** نقلة قانونية عشوائية بمسافة مربع واحد (بدون ترقية). تُرجع FEN بعدها */
export function randomOneSquareMove(probe: ProbeBoard, color: Color): string | null {
  const options: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = probe.board()[r]![f];
      if (!p || p.color !== color) continue;
      for (const m of probe.moves({ square: FILES[f]! + (8 - r), verbose: true })) {
        const df = Math.abs(FILES.indexOf(m.to[0]!) - FILES.indexOf(m.from[0]!));
        const dr = Math.abs(Number(m.to[1]) - Number(m.from[1]));
        if (Math.max(df, dr) === 1 && !m.promotion) options.push(m);
      }
    }
  }
  if (!options.length) return null;
  const chosen = options[Math.floor(Math.random() * options.length)]!;
  return probe.move({ from: chosen.from, to: chosen.to }) ? probe.fen() : null;
}
