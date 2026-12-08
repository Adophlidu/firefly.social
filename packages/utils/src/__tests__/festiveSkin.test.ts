import { createHash } from 'node:crypto';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    applyFestiveSkin,
    FESTIVE_SKIN,
    FESTIVE_SKIN_CHANGE_EVENT,
    FESTIVE_SKIN_DARK_DEFAULT_KEY,
    FESTIVE_SKIN_INIT_SCRIPT,
    FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH,
    FESTIVE_SKIN_PREVIEW_KEY,
    FESTIVE_SKIN_STORAGE_KEY,
    isFestiveSeason,
    isFestiveSkinApplied,
    isFestiveSkinAvailable,
    msUntilNextLocalMidnight,
    readFestiveSkinPreference,
    readFestiveSkinPreview,
    resolveFestiveSkinActive,
} from '../festiveSkin';
import { readPersistedThemeMode, THEME_COLOR_DARK, THEME_STORAGE_KEY } from '../resolveIsDarkMode';

function createStorage(entries: Record<string, string> = {}) {
    const map = new Map(Object.entries(entries));
    return { getItem: (key: string) => map.get(key) ?? null };
}

function persisted(preference: string) {
    return JSON.stringify({ state: { preference, sound: false }, version: 0 });
}

// Local-time constructor on purpose: the season follows the visitor's calendar, not UTC.
const local = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour);

describe('isFestiveSeason', () => {
    it.each([
        [local(2026, 11, 30, 23), false],
        [local(2026, 12, 1, 0), true],
        [local(2026, 12, 15, 0), true],
        [local(2026, 12, 25), true],
        [local(2026, 12, 31, 23), true],
        [local(2027, 1, 1, 0), true],
        [local(2027, 1, 2, 23), true],
        [local(2027, 1, 3, 0), false],
        [local(2026, 7, 15), false],
        [local(2026, 11, 15), false],
    ])('%s -> %s', (date, expected) => {
        expect(isFestiveSeason(date)).toBe(expected);
    });
});

describe('msUntilNextLocalMidnight', () => {
    it('lands one second into the next local day', () => {
        const now = local(2026, 12, 14, 23);
        const fireAt = new Date(now.getTime() + msUntilNextLocalMidnight(now));
        expect([fireAt.getMonth(), fireAt.getDate(), fireAt.getHours(), fireAt.getSeconds()]).toEqual([11, 15, 0, 1]);
        expect(isFestiveSeason(fireAt)).toBe(true);
    });

    it('rolls over the year', () => {
        const now = local(2027, 1, 2, 18);
        const fireAt = new Date(now.getTime() + msUntilNextLocalMidnight(now));
        expect([fireAt.getFullYear(), fireAt.getMonth(), fireAt.getDate()]).toEqual([2027, 0, 3]);
        expect(isFestiveSeason(fireAt)).toBe(false);
        const eve = local(2026, 12, 31, 12);
        expect(new Date(eve.getTime() + msUntilNextLocalMidnight(eve)).getFullYear()).toBe(2027);
    });
});

describe('preference and preview', () => {
    it('defaults to auto without a stored value', () => {
        expect(readFestiveSkinPreference(createStorage())).toBe('auto');
    });

    it('reads the zustand persist payload', () => {
        expect(readFestiveSkinPreference(createStorage({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('off') }))).toBe('off');
        expect(readFestiveSkinPreference(createStorage({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('auto') }))).toBe(
            'auto',
        );
    });

    it.each(['{not json', 'null', '42', '{"state":null}', '{"state":{"preference":"on"}}'])(
        'falls back to auto for %s',
        (raw) => {
            expect(readFestiveSkinPreference(createStorage({ [FESTIVE_SKIN_STORAGE_KEY]: raw }))).toBe('auto');
        },
    );

    it('survives a storage that throws', () => {
        const storage = {
            getItem: () => {
                throw new DOMException('denied', 'SecurityError');
            },
        };
        expect(readFestiveSkinPreference(storage)).toBe('auto');
        expect(readFestiveSkinPreview(storage)).toBe(false);
    });

    it('reads the QA preview key only when it is exactly "1"', () => {
        expect(readFestiveSkinPreview(createStorage({ [FESTIVE_SKIN_PREVIEW_KEY]: '1' }))).toBe(true);
        expect(readFestiveSkinPreview(createStorage({ [FESTIVE_SKIN_PREVIEW_KEY]: 'true' }))).toBe(false);
        expect(readFestiveSkinPreview(createStorage())).toBe(false);
    });

    it('makes the skin available out of season only with the preview key', () => {
        const now = local(2026, 7, 1);
        expect(isFestiveSkinAvailable({ now, storage: createStorage() })).toBe(false);
        expect(isFestiveSkinAvailable({ now, storage: createStorage({ [FESTIVE_SKIN_PREVIEW_KEY]: '1' }) })).toBe(true);
    });

    it('never lets the preview override an explicit off', () => {
        const storage = createStorage({ [FESTIVE_SKIN_PREVIEW_KEY]: '1' });
        expect(resolveFestiveSkinActive('off', { now: local(2026, 12, 25), storage })).toBe(false);
        expect(resolveFestiveSkinActive('auto', { now: local(2026, 7, 1), storage })).toBe(true);
        expect(resolveFestiveSkinActive('auto', { now: local(2026, 7, 1), storage: createStorage() })).toBe(false);
    });
});

describe('applyFestiveSkin', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sets and removes the attribute and announces each change once', () => {
        const target = new EventTarget();
        const listener = vi.fn();
        target.addEventListener(FESTIVE_SKIN_CHANGE_EVENT, listener);
        vi.stubGlobal('window', target);

        const root: { dataset: Record<string, string | undefined> } = { dataset: {} };

        applyFestiveSkin(true, root);
        expect(root.dataset.skin).toBe(FESTIVE_SKIN);
        expect(isFestiveSkinApplied(root)).toBe(true);
        expect(listener).toHaveBeenCalledTimes(1);

        // No change, no event: listeners re-render on it.
        applyFestiveSkin(true, root);
        expect(listener).toHaveBeenCalledTimes(1);

        applyFestiveSkin(false, root);
        expect('skin' in root.dataset).toBe(false);
        expect(isFestiveSkinApplied(root)).toBe(false);
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('is a no-op without a document', () => {
        expect(() => applyFestiveSkin(true)).not.toThrow();
        expect(isFestiveSkinApplied()).toBe(false);
    });
});

describe('FESTIVE_SKIN_INIT_SCRIPT', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    /**
     * Runs the inline script the way the browser would, against a stub document and storage.
     * The script only touches `document.documentElement.dataset`, `localStorage` and `Date`, so the
     * stubs shadow the globals as function parameters; `Date` comes from vitest's fake clock.
     */
    function runInitScriptOn(entries: Record<string, string> = {}) {
        const dataset: Record<string, string | undefined> = {};
        const classes = new Set(['light']);
        const meta = { content: '#ffffff' };
        const values = new Map(Object.entries(entries));
        const storage = {
            getItem: (key: string) => values.get(key) ?? null,
            setItem: (key: string, value: string) => void values.set(key, value),
        };
        const document = {
            documentElement: {
                dataset,
                classList: {
                    add: (name: string) => void classes.add(name),
                    remove: (name: string) => void classes.delete(name),
                },
            },
            querySelector: () => ({ setAttribute: (_: string, value: string) => void (meta.content = value) }),
        };
        // eslint-disable-next-line @typescript-eslint/no-implied-eval -- evaluating the inline script is the point of the test
        new Function('document', 'localStorage', FESTIVE_SKIN_INIT_SCRIPT)(document, storage);
        return { skin: dataset.skin, classes, meta, values };
    }

    function runInitScript(entries: Record<string, string> = {}) {
        return runInitScriptOn(entries).skin;
    }

    const themePayload = (themeMode: string) => JSON.stringify({ state: { themeMode }, version: 0 });

    it('makes dark the theme the first time the skin is on', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        for (const entries of [
            {},
            { [THEME_STORAGE_KEY]: themePayload('default') },
            { [THEME_STORAGE_KEY]: '{oops' },
        ]) {
            const result = runInitScriptOn(entries);
            expect(readPersistedThemeMode({ getItem: (key) => result.values.get(key) ?? null })).toBe('dark');
            expect([...result.classes]).toEqual(['dark']);
            expect(result.meta.content).toBe(THEME_COLOR_DARK);
            expect(result.values.get(FESTIVE_SKIN_DARK_DEFAULT_KEY)).toBe('1');
        }
    });

    it('keeps an explicit Light or Dark choice', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        const light = runInitScriptOn({ [THEME_STORAGE_KEY]: themePayload('light') });
        expect(light.values.get(THEME_STORAGE_KEY)).toBe(themePayload('light'));
        expect([...light.classes]).toEqual(['light']);
        expect(light.meta.content).toBe('#ffffff');
        const dark = runInitScriptOn({ [THEME_STORAGE_KEY]: themePayload('dark') });
        expect(dark.values.get(THEME_STORAGE_KEY)).toBe(themePayload('dark'));
    });

    it('defaults to dark only once, so going back to System sticks', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        const result = runInitScriptOn({
            [FESTIVE_SKIN_DARK_DEFAULT_KEY]: '1',
            [THEME_STORAGE_KEY]: themePayload('default'),
        });
        expect(result.skin).toBe(FESTIVE_SKIN);
        expect(result.values.get(THEME_STORAGE_KEY)).toBe(themePayload('default'));
        expect([...result.classes]).toEqual(['light']);
    });

    it('leaves the theme alone while the skin is off', () => {
        vi.useFakeTimers({ now: local(2026, 7, 1) });
        const outOfSeason = runInitScriptOn();
        expect(outOfSeason.values.size).toBe(0);
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        const optedOut = runInitScriptOn({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('off') });
        expect(optedOut.values.has(THEME_STORAGE_KEY)).toBe(false);
        expect(optedOut.values.has(FESTIVE_SKIN_DARK_DEFAULT_KEY)).toBe(false);
    });

    it('marks the document in season', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24, 20) });
        expect(runInitScript()).toBe(FESTIVE_SKIN);
        expect(runInitScript({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('auto') })).toBe(FESTIVE_SKIN);
    });

    it('agrees with isFestiveSeason on the boundaries', () => {
        for (const date of [
            local(2026, 11, 30, 23),
            local(2026, 12, 1, 0),
            local(2027, 1, 2, 23),
            local(2027, 1, 3, 0),
        ]) {
            vi.useFakeTimers({ now: date });
            expect(runInitScript()).toBe(isFestiveSeason(date) ? FESTIVE_SKIN : undefined);
        }
    });

    it('leaves the document alone out of season', () => {
        vi.useFakeTimers({ now: local(2026, 7, 1) });
        expect(runInitScript()).toBeUndefined();
    });

    it('respects the opt-out', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        expect(runInitScript({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('off') })).toBeUndefined();
        expect(
            runInitScript({ [FESTIVE_SKIN_STORAGE_KEY]: persisted('off'), [FESTIVE_SKIN_PREVIEW_KEY]: '1' }),
        ).toBeUndefined();
    });

    it('turns on out of season with the preview key', () => {
        vi.useFakeTimers({ now: local(2026, 7, 1) });
        expect(runInitScript({ [FESTIVE_SKIN_PREVIEW_KEY]: '1' })).toBe(FESTIVE_SKIN);
    });

    it('treats a corrupt payload as auto, like readFestiveSkinPreference', () => {
        vi.useFakeTimers({ now: local(2026, 12, 24) });
        const entries = { [FESTIVE_SKIN_STORAGE_KEY]: '{oops' };
        expect(readFestiveSkinPreference(createStorage(entries))).toBe('auto');
        expect(runInitScript(entries)).toBe(FESTIVE_SKIN);
    });

    it('matches the CSP hash the apps allow', () => {
        const digest = createHash('sha256').update(FESTIVE_SKIN_INIT_SCRIPT).digest('base64');
        expect(FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH).toBe(`'sha256-${digest}'`);
    });
});
