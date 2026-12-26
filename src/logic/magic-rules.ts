/** قواعد الترقية في النمط السحري */
import type { ChessLike, Color, MagicState, PieceType } from "./types";

export interface MagicContext {
  chess(): ChessLike | null | undefined;
  state(): MagicState | null | undefined;
}

const PROMOTABLE: readonly PieceType[] = ["q", "r", "b", "n"];

export function createMagicRules(ctx: MagicContext) {
  function hasPiece(color: Color, type: PieceType): boolean {
    const chess = ctx.chess();
    if (!chess || !color) return false;
    return chess.board().some((row) => row.some((p) => !!p && p.color === color && p.type === type));
  }

  function promotionCount(color: Color, type: PieceType): number {
    return Number(ctx.state()?.promotedPieces?.[color]?.[type] || 0);
  }

  function promotionLimit(type: PieceType): number {
    return type === "q" || type === "r" ? 2 : 1;
  }

  function canPromoteType(color: Color, type: PieceType): boolean {
    if (!ctx.state() || !PROMOTABLE.includes(type)) return false;
    if (promotionCount(color, type) >= promotionLimit(type)) return false;
    // لا ملكة ثانية قبل أن تموت الأصلية
    if (type === "q" && promotionCount(color, "q") === 0 && hasPiece(color, "q")) return false;
    return true;
  }

  function availablePairType(color: Color): "q" | "r" | null {
    for (const type of ["q", "r"] as const) {
      if (canPromoteType(color, type) && promotionCount(color, type) === 0) return type;
    }
    return null;
  }

  return { hasPiece, promotionCount, promotionLimit, canPromoteType, availablePairType };
}
