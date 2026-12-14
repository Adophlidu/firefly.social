import { toBigNumberOrNull } from '#/formatUsdCents.js';

interface SortCardsByBbbvOptions<T> {
    /** BBBV in cents; defaults to `buybackBaseValueInUsd`. */
    getBbbv?: (card: T) => string | null | undefined;
    /** Defaults to `name`. */
    getName?: (card: T) => string | null | undefined;
}

interface DefaultSortableCard {
    buybackBaseValueInUsd?: string | null;
    name?: string | null;
}

function defaultGetBbbv(card: unknown) {
    return (card as DefaultSortableCard).buybackBaseValueInUsd;
}

function defaultGetName(card: unknown) {
    return (card as DefaultSortableCard).name;
}

/**
 * Sorts by BBBV descending, then name A-Z; cards without a BBBV go last. Returns a new array and
 * keeps the input order for ties (Array#sort is stable).
 */
export function sortCardsByBbbv<T>(cards: readonly T[], options?: SortCardsByBbbvOptions<T>): T[] {
    const getBbbv = options?.getBbbv ?? defaultGetBbbv;
    const getName = options?.getName ?? defaultGetName;

    return [...cards].sort((a, b) => {
        const bbbvA = toBigNumberOrNull(getBbbv(a));
        const bbbvB = toBigNumberOrNull(getBbbv(b));
        if (bbbvA && bbbvB) {
            const compared = bbbvB.comparedTo(bbbvA) ?? 0;
            if (compared !== 0) return compared;
        } else if (bbbvA || bbbvB) {
            return bbbvA ? -1 : 1;
        }
        return (getName(a) ?? '').localeCompare(getName(b) ?? '', 'en', { sensitivity: 'base' });
    });
}
