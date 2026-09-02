import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const globalsCss = readFileSync(fileURLToPath(new URL('../../src/globals.css', import.meta.url)), 'utf8');
const rootRoute = readFileSync(fileURLToPath(new URL('../../src/routes/__root.tsx', import.meta.url)), 'utf8');
const sharedTokensCss = readFileSync(
    fileURLToPath(new URL('../../../../packages/design/styles/tokens.css', import.meta.url)),
    'utf8',
);

describe('wallet theme class contract', () => {
    it('drives the theme with explicit classes from the shared design tokens', () => {
        // The palette lives in @dimensiondev/design, not an inline copy in this app.
        expect(globalsCss).toContain("@import '@dimensiondev/design/styles/tokens.css';");
        expect(globalsCss).not.toMatch(/^\.light \{$/mu);
        expect(globalsCss).not.toMatch(/^\.dark \{$/mu);
        // The explicit theme classes the host toggles are defined there…
        expect(sharedTokensCss).toContain('.light {');
        expect(sharedTokensCss).toContain('.dark {');
        // …after the prefers-color-scheme fallback, so a host choice always wins.
        expect(sharedTokensCss.indexOf('.light {')).toBeGreaterThan(
            sharedTokensCss.indexOf('@media (prefers-color-scheme: dark)'),
        );
    });

    it('falls back to the host theme before hydration', () => {
        expect(rootRoute).toContain('THEME_INIT_SCRIPT');
        expect(rootRoute).toContain('@dimensiondev/utils/resolveIsDarkMode');
    });

    it('keeps the resolved theme class during route renders', () => {
        expect(rootRoute).toContain("isDarkMode ? 'dark' : 'light'");
        expect(rootRoute).not.toContain('<ThemeHandler />');
    });
});
