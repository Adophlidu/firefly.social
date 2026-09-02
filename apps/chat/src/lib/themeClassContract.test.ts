import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const layoutSource = readFileSync(fileURLToPath(new URL('../app/layout.tsx', import.meta.url)), 'utf8');
const themeSyncSource = readFileSync(fileURLToPath(new URL('../components/ThemeSync.tsx', import.meta.url)), 'utf8');
const useIsDarkModeSource = readFileSync(fileURLToPath(new URL('../hooks/useIsDarkMode.ts', import.meta.url)), 'utf8');
const tailwindConfigSource = readFileSync(fileURLToPath(new URL('../../tailwind.config.cjs', import.meta.url)), 'utf8');
const globalsCssSource = readFileSync(fileURLToPath(new URL('../app/globals.css', import.meta.url)), 'utf8');

describe('chat theme class contract', () => {
    it('falls back to the host theme before hydration', () => {
        expect(layoutSource).toContain('EMBEDDED_THEME_INIT_SCRIPT');
        expect(layoutSource).toContain('SiteCookies.FireflyRootClass');
    });

    it('keeps the resolved theme class during route renders', () => {
        expect(themeSyncSource).toContain('applyDocumentThemeClass');
        expect(useIsDarkModeSource).toContain('readRootClassFromCookie');
        expect(useIsDarkModeSource).toContain('readPersistedThemeMode');
        expect(useIsDarkModeSource).toContain('PREFERS_DARK_QUERY');
    });

    it('exposes the Modal surface tokens used by @dimensiondev/ui', () => {
        expect(tailwindConfigSource).toContain("lightBottom: 'var(--m-light-bottom)'");
        expect(tailwindConfigSource).toContain("darkBottom: 'var(--color-dark-bottom)'");
        expect(globalsCssSource).toContain('--m-light-bottom:');
        expect(globalsCssSource).toContain('--color-dark-bottom:');
    });
});
