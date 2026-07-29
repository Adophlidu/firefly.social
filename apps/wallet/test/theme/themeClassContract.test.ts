import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const globalsCss = readFileSync(fileURLToPath(new URL('../../src/globals.css', import.meta.url)), 'utf8');
const rootRoute = readFileSync(fileURLToPath(new URL('../../src/routes/__root.tsx', import.meta.url)), 'utf8');

describe('wallet theme class contract', () => {
    it('uses explicit theme classes instead of an independent media-query theme', () => {
        expect(globalsCss).not.toContain('@media (prefers-color-scheme: dark)');
        expect(globalsCss).toContain('.light {');
        expect(globalsCss).toContain('.dark {');
    });

    it('falls back to the host theme before hydration', () => {
        expect(rootRoute).toContain("localStorage.getItem('global-theme-state')");
        expect(rootRoute).toContain('firefly_root_class=');
    });

    it('keeps the resolved theme class during route renders', () => {
        expect(rootRoute).toContain("isDarkMode ? 'dark' : 'light'");
        expect(rootRoute).not.toContain('<ThemeHandler />');
    });
});
