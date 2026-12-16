import { tbdMatch } from '#/app/cs2/services/bracket/swiss.js';
import type { BracketMatch, PlayoffRound } from '#/app/cs2/services/bracket/types.js';

export interface NamedMatch {
    name: string;
    match: BracketMatch;
}

/** Eight-team single elimination plus a 3rd place decider, all BO3. Matched in this order. */
const PLAYOFF_ROUNDS: Array<{ key: PlayoffRound['key']; size: number; pattern: RegExp }> = [
    { key: 'quarterfinals', size: 4, pattern: /quarter/i },
    { key: 'semifinals', size: 2, pattern: /semi/i },
    { key: 'thirdPlace', size: 1, pattern: /3rd|third|bronze/i },
    { key: 'final', size: 1, pattern: /final/i },
];

/** Bracket slot from names like `Quarterfinal 2: G2 vs FURIA`; null when unnumbered. */
function slotIndex(name: string): number | null {
    const match = /(?:final|semifinal|quarterfinal)s?\s*(\d+)/i.exec(name);
    return match ? Number(match[1]) - 1 : null;
}

/** Sorts playoff matches into rounds by their PandaScore names; missing slots stay TBD. */
export function buildPlayoffs(matches: NamedMatch[]): PlayoffRound[] {
    const claimed = new Set<NamedMatch>();

    return PLAYOFF_ROUNDS.map(({ key, size, pattern }) => {
        const inRound = matches.filter((item) => !claimed.has(item) && pattern.test(item.name));
        inRound.forEach((item) => claimed.add(item));

        const slots: Array<BracketMatch | undefined> = Array.from({ length: size });
        const unnumbered: BracketMatch[] = [];
        for (const item of [...inRound].sort((a, b) => (a.match.beginAt ?? '').localeCompare(b.match.beginAt ?? ''))) {
            const index = slotIndex(item.name);
            if (index !== null && index < size && !slots[index]) slots[index] = item.match;
            else unnumbered.push(item.match);
        }

        return {
            key,
            matches: slots.map((slot, i) => slot ?? unnumbered.shift() ?? tbdMatch(`${key}-${i}`, 3)),
        };
    });
}
