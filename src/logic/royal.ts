/** عجلة الحظ، الطريق الملكي، ومكافأة سلسلة الانتصارات */

export interface Loot { coins?: number; gems?: number; xp?: number; spins?: number; freezes?: number; }
export interface WheelPrize { p: Loot; w: number; rare?: number; }

const PITY_LIMIT = 7;

/** سحب موزون. بعد 7 لفات بلا جائزة نادرة تُضمن واحدة */
export function pickPrize<T extends WheelPrize>(prizes: readonly T[], pity: number, random: () => number): T {
  const pool = pity >= PITY_LIMIT ? prizes.filter((x) => x.rare) : prizes;
  let v = random() * pool.reduce((sum, x) => sum + x.w, 0);
  for (const prize of pool) {
    v -= prize.w;
    if (v < 0) return prize;
  }
  return pool[0]!;
}

export function roadReward(level: number): Loot {
  const p: Loot = { coins: 50 + level * 25 };
  if (level % 3 === 0) p.gems = level <= 30 ? 4 + level : 35;
  if (level % 5 === 0) p.spins = 1;
  if (level % 10 === 0) p.freezes = 1;
  if (level === 30) p.gems = 150;
  if (level === 50) p.gems = 200;
  if (level === 100) p.gems = 500;
  return p;
}

export function roadReadyCount(level: number, max: number, claimed: readonly number[]): number {
  let n = 0;
  for (let L = 2; L <= Math.min(level, max); L++) if (!claimed.includes(L)) n++;
  return n;
}

export function streakBonus(streak: number): Loot | null {
  if (streak < 3) return null;
  const p: Loot = { coins: Math.min(500, streak * 50) };
  if (streak % 5 === 0) p.spins = 1;
  if (streak === 10) p.freezes = 1;
  return p;
}
