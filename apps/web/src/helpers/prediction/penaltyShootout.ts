import type { PenaltyKickOutcome } from '@dimensiondev/polymarket/types';

/** Coerce a raw per-kick array into the 0|1|2 union (invalid values fall back to 0/pending). */
export function sanitizePenaltyKicks(values: readonly number[] | undefined | null): PenaltyKickOutcome[] {
    if (!values?.length) return [];
    return values.map((value) => (value === 1 || value === 2 ? value : 0));
}

/** Count of scored kicks (outcome === 1) for one shootout side. 0 when absent/empty. */
export function getPenaltyScore(outcomes: PenaltyKickOutcome[] | undefined | null): number {
    if (!outcomes?.length) return 0;
    return outcomes.filter((kick) => kick === 1).length;
}
