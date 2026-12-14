import type { CardPackTier } from '#/types.js';

/** `'UNDER-1-PERCENT'` → `'<1%'`, `13` → `'13%'`; `'--'` when unknown. */
export function formatTierChance(chance: CardPackTier['chance'] | string | null | undefined): string {
    if (chance === 'UNDER-1-PERCENT') return '<1%';
    if (chance === null || chance === undefined || chance === '') return '--';
    const value = typeof chance === 'number' ? chance : Number(chance);
    return Number.isFinite(value) ? `${value}%` : '--';
}
