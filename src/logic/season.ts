/** الموسم الشهري */
import type { Loot } from "./royal";

export const SEASON_TIERS = 30;
export const SEASON_POINTS_PER_TIER = 120;
const POINTS: Record<string, number> = { win: 40, draw: 15, loss: 10 };
const CLOCK_TOLERANCE_MS = 3e5;

export interface Season { key: string; xp: number; claimed: number[]; ts: number; }
export interface SeasonPlayer {
  season2?: Season;
  coins?: number;
  gems?: number;
  rr?: { spins?: number; freezes?: number };
}

export function monthKey(d: Date = new Date()): string {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

export function seasonState(p: SeasonPlayer): Season {
  let s = p.season2;
  if (!s || s.key !== monthKey()) s = p.season2 = { key: monthKey(), xp: 0, claimed: [], ts: 0 };
  s.xp |= 0;
  s.claimed = Array.isArray(s.claimed) ? s.claimed : [];
  s.ts = +s.ts || 0;
  return s;
}

/** وقت الجهاز رجع إلى الوراء */
export function clockTampered(s: Season): boolean {
  return !!s.ts && Date.now() < s.ts - CLOCK_TOLERANCE_MS;
}

export function seasonTier(s: Season): number {
  return Math.min(SEASON_TIERS, Math.floor(s.xp / SEASON_POINTS_PER_TIER));
}

export function seasonReward(tier: number): Loot {
  const r: Loot = { coins: 60 + tier * 20 };
  if (tier % 3 === 0) r.gems = 3 + Math.floor(tier / 3);
  if (tier % 5 === 0) r.spins = 1;
  if (tier % 10 === 0) r.freezes = 1;
  if (tier === SEASON_TIERS) r.gems = (r.gems || 0) + 50;
  return r;
}

/** تُرجع true إذا أضيفت نقاط */
export function addSeasonGame(s: Season, result: string, difficulty: string | undefined): boolean {
  if (clockTampered(s) || difficulty === "easy") return false;
  s.xp = Math.min(SEASON_TIERS * SEASON_POINTS_PER_TIER, s.xp + (POINTS[result] || POINTS.loss!));
  s.ts = Math.max(s.ts, Date.now());
  return true;
}

/** تمنح مكافأة المستوى، أو تُرجع null إذا لم تكن متاحة */
export function claimSeasonTier(p: SeasonPlayer, s: Season, tier: number): Loot | null {
  if (tier > seasonTier(s) || s.claimed.indexOf(tier) >= 0) return null;
  s.claimed.push(tier);
  const r = seasonReward(tier);
  if (r.coins) p.coins = (p.coins! | 0) + r.coins;
  if (r.gems) p.gems = (p.gems! | 0) + r.gems;
  const rr = p.rr || (p.rr = {});
  if (r.spins) rr.spins = (rr.spins! | 0) + r.spins;
  if (r.freezes) rr.freezes = (rr.freezes! | 0) + r.freezes;
  s.ts = Math.max(s.ts, Date.now());
  return r;
}
