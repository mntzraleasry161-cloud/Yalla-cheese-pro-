/** التحقق من الترقية السحرية وتطبيق أثرها */
import type { Color, PieceType } from "./types";
import type { MagicMatch } from "./magic-state";
import type { createMagicRules } from "./magic-rules";

type Rules = ReturnType<typeof createMagicRules>;

/** رسالة سبب الرفض، أو null إذا كانت الترقية مسموحة */
export function promotionError(rules: Rules, state: MagicMatch, color: Color, type: PieceType): string | null {
  const waiting = !!state.waitingPawns?.[color];
  if (type === "q" || type === "r") {
    if (!waiting) return "🔒 أوصل الجندي الأول وانتظر، ثم أوصل الجندي الثاني";
    if (!rules.canPromoteType(color, type) || rules.promotionCount(color, type) !== 0) {
      return type === "q" && rules.hasPiece(color, "q")
        ? "👑 يجب أن تموت الملكة الأصلية أولاً"
        : "🔒 وصلت إلى الحد المسموح لهذه القطعة";
    }
  } else if (type === "b" || type === "n") {
    if (waiting) return "👑 الجندي المنتظر يحتاج ترقية مزدوجة إلى ملكة أو قلعة";
    if (!rules.canPromoteType(color, type)) return "🔒 يمكنك ترقية فيل واحد وحصان واحد فقط في المباراة";
  }
  return null;
}

export interface Board {
  remove(square: string): unknown;
  put(piece: { type: PieceType; color: Color }, square: string): unknown;
}

/** يسجل الترقية (ويرقي الجندي المنتظر معها) ويُرجع رسالة للاعب */
export function applyPromotion(state: MagicMatch, board: Board, color: Color, type: PieceType): string {
  const waitingSquare = state.waitingPawns?.[color];
  if (!state.promotedPieces) state.promotedPieces = { w: { q: 0, r: 0, b: 0, n: 0 }, b: { q: 0, r: 0, b: 0, n: 0 } };
  if (!state.promotedPieces[color]) state.promotedPieces[color] = { q: 0, r: 0, b: 0, n: 0 };
  const count = waitingSquare ? 2 : 1;
  if (waitingSquare) {
    try {
      board.remove(waitingSquare);
      board.put({ type, color }, waitingSquare);
    } catch {
      /* نفس سلوك الأصل: نتجاهل الخطأ */
    }
    state.waitingPawns[color] = null;
  }
  state.promotedPieces[color][type] = (state.promotedPieces[color][type] || 0) + count;
  state.promotionCounts[color] = (state.promotionCounts[color] || 0) + count;
  if (waitingSquare) return type === "q" ? "👑 تمت ترقية الجنديين إلى ملكتين" : "🏰 تمت ترقية الجنديين إلى قلعتين";
  return type === "b" ? "♝ تمت ترقية الجندي إلى فيل" : "🐎 تمت ترقية الجندي إلى حصان";
}
