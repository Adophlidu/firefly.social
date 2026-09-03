/// @vitest-environment jsdom

import { THEME_STORAGE_KEY } from '@dimensiondev/utils/resolveIsDarkMode';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { applyHostTheme, resolveHostIsDarkMode, startThemeSync } from '#/lib/themeSync.js';

const osTheme = { isDark: false, listeners: new Set<() => void>() };

function stubMatchMedia() {
    // jsdom's own matchMedia never changes and never fires, so the OS preference is faked.
    window.matchMedia = ((query: string) => ({
        matches: osTheme.isDark,
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: () => void) => osTheme.listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => osTheme.listeners.delete(listener),
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
}

function setOsTheme(isDark: boolean) {
    osTheme.isDark = isDark;

    for (const listener of osTheme.listeners) listener();
}

function persistThemeMode(mode: string) {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ state: { themeMode: mode }, version: 0 }));
}

function rootClasses() {
    return [...document.documentElement.classList];
}

beforeEach(() => {
    stubMatchMedia();
});

afterEach(() => {
    osTheme.isDark = false;
    osTheme.listeners.clear();
    localStorage.clear();
    document.cookie = 'firefly_root_class=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.documentElement.classList.remove('dark', 'light');
});

describe('resolveHostIsDarkMode', () => {
    test('lets an explicit host theme win over the OS preference', () => {
        setOsTheme(true);
        persistThemeMode('light');
        expect(resolveHostIsDarkMode()).toBe(false);

        persistThemeMode('dark');
        setOsTheme(false);
        expect(resolveHostIsDarkMode()).toBe(true);
    });

    test('follows the OS preference while the host theme is "default"', () => {
        persistThemeMode('default');

        setOsTheme(true);
        expect(resolveHostIsDarkMode()).toBe(true);

        setOsTheme(false);
        expect(resolveHostIsDarkMode()).toBe(false);
    });

    test('falls back to the host root-class cookie when nothing is persisted', () => {
        document.cookie = 'firefly_root_class=dark';
        expect(resolveHostIsDarkMode()).toBe(true);
    });

    test('falls back to the OS preference when there is no host state at all', () => {
        setOsTheme(true);
        expect(resolveHostIsDarkMode()).toBe(true);
    });
});

describe('applyHostTheme', () => {
    test('replaces the opposite class instead of stacking both', () => {
        persistThemeMode('dark');
        applyHostTheme();
        expect(rootClasses()).toContain('dark');

        persistThemeMode('light');
        applyHostTheme();
        expect(rootClasses()).toContain('light');
        expect(rootClasses()).not.toContain('dark');
    });
});

describe('startThemeSync', () => {
    test('applies the host theme right away', () => {
        persistThemeMode('dark');

        const stop = startThemeSync();
        expect(rootClasses()).toContain('dark');
        stop();
    });

    test('re-resolves when the host writes a new theme in another document', () => {
        persistThemeMode('light');
        const stop = startThemeSync();
        expect(rootClasses()).toContain('light');

        persistThemeMode('dark');
        window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
        expect(rootClasses()).toContain('dark');

        stop();
    });

    test('re-resolves when the host clears its storage', () => {
        persistThemeMode('dark');
        const stop = startThemeSync();

        localStorage.clear();
        window.dispatchEvent(new StorageEvent('storage', { key: null }));
        expect(rootClasses()).toContain('light');

        stop();
    });

    test('ignores writes to unrelated storage keys', () => {
        persistThemeMode('light');
        const stop = startThemeSync();

        persistThemeMode('dark');
        window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }));
        expect(rootClasses()).toContain('light');

        stop();
    });

    test('follows an OS switch while the host theme is "default"', () => {
        persistThemeMode('default');
        const stop = startThemeSync();
        expect(rootClasses()).toContain('light');

        setOsTheme(true);
        expect(rootClasses()).toContain('dark');

        stop();
    });

    test('keeps an explicit host theme across an OS switch', () => {
        persistThemeMode('light');
        const stop = startThemeSync();

        setOsTheme(true);
        expect(rootClasses()).toContain('light');

        stop();
    });

    test('stops listening once unsubscribed', () => {
        persistThemeMode('light');
        startThemeSync()();

        persistThemeMode('dark');
        window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
        setOsTheme(true);
        expect(rootClasses()).toContain('light');
    });
});
