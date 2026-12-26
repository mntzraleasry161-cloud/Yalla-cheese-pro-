/** نظام المستويات: الخبرة، المنحنى، السجل، ومنع التكرار */

export type Result = "win" | "loss" | "draw";
export type Difficulty = "easy" | "medium" | "hard";

export interface LogEntry { t: number; s: string; x: number; r: string; }
export interface Pending { from: number; to: number; bonus: number; }
export interface LevelState {
  v: number;
  log: LogEntry[];
  games: string[];
  puzzles: string[];
  opp: { day?: string; n?: Record<string, number> };
  pending: Pending | null;
  /** آخر مستوى صُرفت مكافأته */
  paid: number;
}
export interface Player { xp?: number; level?: number; coins?: number; lvl?: LevelState; }
export interface GameOutcome {
  id?: string;
  result?: Result;
  difficulty?: string;
  plies?: number;
  online?: boolean;
  opponent?: string;
}

export interface LevelsContext {
  player(): Player | undefined;
  save(): void;
  onXp(detail: { amount: number; source?: string; before: number; after: number }): void;
}

const MAX = 100; // للتوسع مستقبلاً يكفي رفع هذا الرقم
const MIN_PLIES = 10;
const OPP_PER_DAY = 5;
const COINS_PER_LEVEL = 150;
const AI: Record<Difficulty, readonly [xp: number, name: string]> = {
  easy: [30, "سهل"],
  medium: [50, "متوسط"],
  hard: [80, "صعب"],
};
const BADGES: readonly (readonly [at: number, icon: string, name: string])[] = [
  [1, "♟️", "مبتدئ"], [10, "🥈", "مقاتل"], [20, "🥇", "فارس"], [30, "🛡️", "حارس الرقعة"],
  [40, "⚔️", "قائد"], [50, "💠", "أستاذ"], [60, "🔮", "أستاذ كبير"], [70, "🔥", "أسطورة"],
  [80, "👑", "ملك"], [90, "🐉", "إمبراطور"], [100, "🌟", "سيد الشطرنج"],
];

/** خبرة الانتقال من المستوى L إلى L+1: 250 للمستويات 1-3 ثم تزيد 25 لكل مستوى */
function need(L: number): number {
  return 250 + 25 * Math.max(0, L - 3);
}
/** مجموع الخبرة اللازمة للوصول إلى المستوى L */
function total(L: number): number {
  const n = Math.max(0, L - 4);
  return 250 * (L - 1) + (25 * n * (n + 1)) / 2;
}
function levelOf(xp: number): number {
  let L = 1;
  while (L < MAX && xp >= total(L + 1)) L++;
  return L;
}
function badge(L: number) {
  let found = BADGES[0]!;
  for (const b of BADGES) if (L >= b[0]) found = b;
  return { at: found[0], icon: found[1], name: found[2] };
}
/** يضيف المفتاح مرة واحدة فقط، ويحتفظ بآخر 300 */
function once(list: string[], key: string): boolean {
  if (list.indexOf(key) > -1) return false;
  list.push(key);
  if (list.length > 300) list.shift();
  return true;
}

export function createLevels(ctx: LevelsContext) {
  function state(): LevelState {
    const p = ctx.player()!;
    let s = p.lvl;
    if (!s || typeof s !== "object") {
      s = p.lvl = { v: 2, log: [], games: [], puzzles: [], opp: {}, pending: null, paid: 1 };
      // ترحيل لمرة واحدة: لا يفقد اللاعب القديم مستواه مع المنحنى الجديد
      const xp = Math.max(0, Number(p.xp) || 0);
      const old = Math.min(MAX, Math.max(1, Number(p.level) || 1, Math.floor(xp / 250) + 1));
      if (levelOf(xp) < old) p.xp = total(old) + Math.min(need(old) - 1, xp % 250);
      s.paid = levelOf(Number(p.xp) || 0);
    }
    if (!Array.isArray(s.log)) s.log = [];
    if (!Array.isArray(s.games)) s.games = [];
    if (!Array.isArray(s.puzzles)) s.puzzles = [];
    if (!s.opp) s.opp = {};
    return s;
  }

  function info() {
    const p = ctx.player();
    if (!p) return null;
    state();
    const xp = Math.max(0, Number(p.xp) || 0);
    const level = levelOf(xp);
    const max = level >= MAX;
    const into = xp - total(level);
    const n = need(level);
    return {
      level, xp,
      into: max ? n : into,
      need: n,
      left: max ? 0 : n - into,
      pct: max ? 100 : (into / n) * 100,
      max,
      badge: badge(level),
    };
  }

  function save(): void {
    try {
      ctx.save();
    } catch (e) {
      console.warn("[levels:save]", e);
    }
  }

  function log(source: string, xp?: number, reward?: string): void {
    const s = state();
    s.log.unshift({ t: Date.now(), s: source, x: xp || 0, r: reward || "" });
    if (s.log.length > 200) s.log.length = 200;
  }

  /** الدالة الوحيدة التي تضيف خبرة. لا تقبل قيماً سالبة */
  function add(amount: number, source?: string) {
    const p = ctx.player();
    amount = Math.floor(Number(amount) || 0);
    if (!p || amount <= 0) return null;
    const s = state();
    const before = info()!.level;
    p.xp = (Number(p.xp) || 0) + amount;
    const after = levelOf(p.xp);
    p.level = after;
    log(source || "خبرة", amount);
    let bonus = 0;
    if (after > s.paid) {
      bonus = (after - s.paid) * COINS_PER_LEVEL;
      s.paid = after;
      p.coins = (Number(p.coins) || 0) + bonus;
      log("مكافأة الترقية التلقائية", 0, "🪙 " + bonus);
    }
    if (after > before) {
      const q = s.pending;
      s.pending = { from: q ? q.from : before, to: after, bonus: (q ? q.bonus : 0) + bonus };
    }
    save();
    try {
      ctx.onXp({ amount, source, before, after });
    } catch {
      /* مستمعو الحدث لا يوقفون منح الخبرة */
    }
    return { before, after, bonus };
  }

  /** مباراة منتهية. تُرجع الخبرة الممنوحة */
  function game(o: GameOutcome): number {
    if (!ctx.player() || !o || !o.id) return 0;
    const s = state();
    if (!once(s.games, String(o.id))) return 0;
    if ((o.plies! | 0) < MIN_PLIES) {
      log("مباراة أقصر من " + MIN_PLIES + " نقلات — بلا خبرة", 0);
      save();
      return 0;
    }
    if (o.online && o.opponent) {
      const day = new Date().toDateString();
      let record = s.opp;
      if (record.day !== day) s.opp = record = { day, n: {} };
      const n = record.n!;
      n[o.opponent] = (n[o.opponent]! | 0) + 1;
      if (n[o.opponent]! > OPP_PER_DAY) {
        log("تجاوزت حد المباريات المحتسبة مع الخصم نفسه اليوم", 0);
        save();
        return 0;
      }
    }
    let xp = 20;
    let label = "إكمال مباراة";
    if (o.result === "win") {
      const a = AI[o.difficulty as Difficulty] || AI.medium;
      xp += o.online ? 100 : a[0];
      label = o.online ? "فوز أونلاين" : "فوز على الكمبيوتر (" + a[1] + ")";
    } else if (o.result === "draw") {
      xp += 25;
      label = "تعادل" + (o.online ? " أونلاين" : "");
    } else {
      label = "إكمال مباراة" + (o.online ? " أونلاين" : "");
    }
    add(xp, label);
    return xp;
  }

  function puzzle(level: number): number {
    if (!ctx.player()) return 0;
    if (!once(state().puzzles, "p" + level)) return 0;
    add(40, "حل لغز المرحلة " + level);
    return 40;
  }

  return { MAX, need, total, levelOf, badge, BADGES, info, add, game, puzzle, state, log, save };
}
