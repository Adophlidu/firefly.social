import { SiteCookies } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import {
    applyDocumentThemeClass,
    createThemeInitScript,
    EMBEDDED_THEME_INIT_SCRIPT,
    normalizeRootClass,
    PREFERS_DARK_QUERY,
    readIsDarkOS,
    readPersistedThemeMode,
    readRootClassFromCookie,
    readThemeSources,
    resolveIsDarkMode,
    THEME_COLOR_DARK,
    THEME_COLOR_LIGHT,
    THEME_INIT_SCRIPT,
    THEME_STORAGE_KEY,
    WEB_THEME_INIT_SCRIPT,
} from '../resolveIsDarkMode';

class FakeStorage implements Pick<Storage, 'getItem'> {
    constructor(private readonly values: Record<string, string>) {}

    getItem(key: string) {
        return this.values[key] ?? null;
    }
}

function createRoot() {
    const tokens = new Set<string>();
    return {
        classList: {
            add: (...next: string[]) => {
                for (const token of next) tokens.add(token);
            },
            remove: (...next: string[]) => {
                for (const token of next) tokens.delete(token);
            },
            has: (token: string) => tokens.has(token),
        },
    };
}

describe('readRootClassFromCookie', () => {
    it('reads the host theme cookie', () => {
        expect(readRootClassFromCookie(`${SiteCookies.FireflyRootClass}=dark`)).toBe('dark');
        expect(readRootClassFromCookie(`locale=en; ${SiteCookies.FireflyRootClass}=light`)).toBe('light');
    });

    it('returns empty when the cookie is missing', () => {
        expect(readRootClassFromCookie('')).toBe('');
        expect(readRootClassFromCookie('locale=en')).toBe('');
    });
});

describe('normalizeRootClass', () => {
    it('keeps only explicit theme classes', () => {
        expect(normalizeRootClass('dark')).toBe('dark');
        expect(normalizeRootClass('light')).toBe('light');
        expect(normalizeRootClass('sepia')).toBeUndefined();
        expect(normalizeRootClass(undefined)).toBeUndefined();
    });
});

describe('readPersistedThemeMode', () => {
    it('reads the zustand persist payload', () => {
        const storage = new FakeStorage({
            [THEME_STORAGE_KEY]: JSON.stringify({ state: { themeMode: 'dark' }, version: 0 }),
        });
        expect(readPersistedThemeMode(storage)).toBe('dark');
    });

    it('returns undefined for missing or invalid payloads', () => {
        expect(readPersistedThemeMode(new FakeStorage({}))).toBeUndefined();
        expect(readPersistedThemeMode(new FakeStorage({ [THEME_STORAGE_KEY]: '{' }))).toBeUndefined();
        expect(
            readPersistedThemeMode(
                new FakeStorage({
                    [THEME_STORAGE_KEY]: JSON.stringify({ state: { themeMode: 'sepia' } }),
                }),
            ),
        ).toBeUndefined();
    });
});

describe('readIsDarkOS', () => {
    it('reads prefers-color-scheme from the injected matchMedia', () => {
        expect(readIsDarkOS(() => ({ matches: true }))).toBe(true);
        expect(readIsDarkOS(() => ({ matches: false }))).toBe(false);
    });
});

describe('readThemeSources', () => {
    it('combines localStorage, cookie, and the OS preference', () => {
        const sources = readThemeSources({
            cookie: `${SiteCookies.FireflyRootClass}=light`,
            storage: new FakeStorage({
                [THEME_STORAGE_KEY]: JSON.stringify({ state: { themeMode: 'dark' }, version: 0 }),
            }),
            matchMedia: () => ({ matches: false }),
        });
        expect(sources).toEqual({ themeMode: 'dark', rootClass: 'light', isDarkOS: false });
        expect(resolveIsDarkMode(sources.themeMode, sources.rootClass, sources.isDarkOS)).toBe(true);
    });
});

describe('resolveIsDarkMode', () => {
    it('uses the persisted theme mode when available', () => {
        expect(resolveIsDarkMode('dark', 'light', false)).toBe(true);
        expect(resolveIsDarkMode('light', 'dark', true)).toBe(false);
    });

    it('uses the operating system for follow-system mode', () => {
        expect(resolveIsDarkMode('default', 'light', true)).toBe(true);
        expect(resolveIsDarkMode('default', 'dark', false)).toBe(false);
    });

    it('uses the host cookie while persisted mode is unavailable', () => {
        expect(resolveIsDarkMode(undefined, 'dark', false)).toBe(true);
        expect(resolveIsDarkMode(undefined, 'light', true)).toBe(false);
    });

    it('falls back to the operating system without a host theme', () => {
        expect(resolveIsDarkMode(undefined, '', true)).toBe(true);
        expect(resolveIsDarkMode(undefined, '', false)).toBe(false);
    });
});

describe('applyDocumentThemeClass', () => {
    it('replaces the opposite theme class', () => {
        const root = createRoot();
        root.classList.add('light');
        applyDocumentThemeClass(true, root);
        expect(root.classList.has('dark')).toBe(true);
        expect(root.classList.has('light')).toBe(false);
    });

    it('marks an embedded document when requested', () => {
        const root = createRoot();
        applyDocumentThemeClass(false, root, { embedded: true });
        expect(root.classList.has('light')).toBe(true);
        expect(root.classList.has('embedded')).toBe(true);
    });
});

describe('createThemeInitScript', () => {
    it('reads localStorage, the host cookie, and the OS query', () => {
        expect(THEME_INIT_SCRIPT).toContain(`localStorage.getItem('${THEME_STORAGE_KEY}')`);
        expect(THEME_INIT_SCRIPT).toContain(`${SiteCookies.FireflyRootClass}=`);
        expect(THEME_INIT_SCRIPT).toContain(PREFERS_DARK_QUERY);
        expect(THEME_INIT_SCRIPT).not.toContain('embedded');
        expect(EMBEDDED_THEME_INIT_SCRIPT).toContain("classList.add('embedded')");
        expect(createThemeInitScript({ markEmbedded: true })).toContain('window.self !== window.top');
    });

    it('syncs the theme-color meta only when requested', () => {
        expect(THEME_INIT_SCRIPT).not.toContain('theme-color');
        expect(WEB_THEME_INIT_SCRIPT).toContain('meta[name="theme-color"]');
        expect(WEB_THEME_INIT_SCRIPT).toContain(`d ? '${THEME_COLOR_DARK}' : '${THEME_COLOR_LIGHT}'`);
        // Creates the meta when missing — React metadata hoisting may order it after the script.
        expect(WEB_THEME_INIT_SCRIPT).toContain("document.createElement('meta')");
        expect(WEB_THEME_INIT_SCRIPT).not.toContain('embedded');
    });
});
