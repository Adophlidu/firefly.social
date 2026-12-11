import { describe, expect, it } from 'vitest';

import {
    isPerpsSharePromptActive,
    notePerpsSharePrompt,
    PERPS_SHARE_PROMPT_ACTIVE_MS,
    rememberPerpsRecapNudge,
    shouldNudgePerpsRecap,
    toIsoWeekKey,
} from '#/components/Perps/perpsRecapNudge.js';

function memoryStorage() {
    const items = new Map<string, string>();
    return {
        items,
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => void items.set(key, value),
    };
}

const ADDRESS = '0xAbC0000000000000000000000000000000000001';

describe('toIsoWeekKey', () => {
    it.each([
        // Weeks start on Monday.
        [Date.UTC(2026, 11, 7), '2026-W50'],
        [Date.UTC(2026, 11, 13, 23, 59), '2026-W50'],
        [Date.UTC(2026, 11, 14), '2026-W51'],
        // 2026-01-01 is a Thursday: week 1 of 2026.
        [Date.UTC(2026, 0, 1), '2026-W01'],
        // 2027-01-01 is a Friday: still the last week of 2026.
        [Date.UTC(2027, 0, 1), '2026-W53'],
        [Date.UTC(2027, 0, 4), '2027-W01'],
        // 2024-12-30 is a Monday whose Thursday is in 2025.
        [Date.UTC(2024, 11, 30), '2025-W01'],
    ])('%s → %s', (time, key) => {
        expect(toIsoWeekKey(time)).toBe(key);
    });
});

describe('weekly recap nudge dedupe', () => {
    const monday = Date.UTC(2026, 11, 7, 9);

    it('nudges once per ISO week per address', () => {
        const storage = memoryStorage();
        expect(shouldNudgePerpsRecap(ADDRESS, monday, storage)).toBe(true);
        rememberPerpsRecapNudge(ADDRESS, monday, storage);
        expect(shouldNudgePerpsRecap(ADDRESS, monday + 5 * 24 * 60 * 60 * 1000, storage)).toBe(false);
        // The next Monday is a new week.
        expect(shouldNudgePerpsRecap(ADDRESS, monday + 7 * 24 * 60 * 60 * 1000, storage)).toBe(true);
    });

    it('keys by the lower-cased address and keeps one entry per address', () => {
        const storage = memoryStorage();
        rememberPerpsRecapNudge(ADDRESS, monday, storage);
        rememberPerpsRecapNudge(ADDRESS.toLowerCase(), monday + 7 * 24 * 60 * 60 * 1000, storage);
        expect([...storage.items.entries()]).toEqual([
            [`firefly:perps:recap-nudge:${ADDRESS.toLowerCase()}`, '2026-W51'],
        ]);
        expect(shouldNudgePerpsRecap('0x0000000000000000000000000000000000000002', monday, storage)).toBe(true);
    });

    it('does not nudge when storage is unavailable or throws', () => {
        expect(shouldNudgePerpsRecap(ADDRESS, monday, undefined)).toBe(false);
        const broken = {
            getItem: () => {
                throw new Error('blocked');
            },
            setItem: () => {
                throw new Error('blocked');
            },
        };
        expect(shouldNudgePerpsRecap(ADDRESS, monday, broken)).toBe(false);
        expect(() => rememberPerpsRecapNudge(ADDRESS, monday, broken)).not.toThrow();
    });
});

describe('share prompt guard', () => {
    it('counts a prompt as on screen for a while after it was shown', () => {
        const now = 1_000_000;
        notePerpsSharePrompt(now);
        expect(isPerpsSharePromptActive(now + 1)).toBe(true);
        expect(isPerpsSharePromptActive(now + PERPS_SHARE_PROMPT_ACTIVE_MS - 1)).toBe(true);
        expect(isPerpsSharePromptActive(now + PERPS_SHARE_PROMPT_ACTIVE_MS)).toBe(false);
    });
});
