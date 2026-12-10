import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

function readWalletFile(path: string): string {
    return readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8');
}

const uiV2Theme = readWalletFile('src/styles/ui-v2.css');
const uiV2ThemeWithoutComments = uiV2Theme.replace(/\/\*[\s\S]*?\*\//gu, '');
const tailwindConfig = readWalletFile('tailwind.config.cjs');
const selectTokenRoute = readWalletFile('src/routes/swap.select-token.tsx');
const migratedComponents = [
    'src/components/SwapUI/TokenSelector/TokenCategoryTabs.tsx',
    'src/components/SwapUI/TokenSelector/NetworkFilterBar.tsx',
    'src/components/SwapUI/TokenSelector/StockTokenItem.tsx',
    'src/components/SwapUI/TokenSelector/StockTokenSections.tsx',
]
    .map(readWalletFile)
    .join('\n');

describe('wallet UI v2 theme contract', () => {
    it('keeps the new palette scoped and independent from legacy variables', () => {
        expect(uiV2Theme).toContain('.ui-v2 {');
        expect(uiV2Theme).toContain('.dark .ui-v2 {');
        expect(uiV2ThemeWithoutComments).not.toContain('var(--color-');
        expect(uiV2ThemeWithoutComments).not.toMatch(/\s--color-/u);
    });

    it('maps the dark palette from the current design system', () => {
        expect(uiV2Theme).toContain('--ui-v2-surface-background: 3 3 3;');
        expect(uiV2Theme).toContain('--ui-v2-surface-base: 23 23 23;');
        expect(uiV2Theme).toContain('--ui-v2-surface-elevated: 36 36 36;');
        expect(uiV2Theme).toContain('--ui-v2-text-primary: 245 245 245;');
        expect(uiV2Theme).toContain('--ui-v2-text-tertiary: 129 129 129;');
        expect(uiV2Theme).toContain('--ui-v2-text-accent: 146 80 255;');
        expect(uiV2Theme).toContain('--ui-v2-text-success: 61 194 51;');
        expect(uiV2Theme).toContain('--ui-v2-border-subtle: 48 48 48;');
    });

    it('keeps the light palette independent from the legacy theme', () => {
        expect(uiV2Theme).toContain('--ui-v2-surface-background: 255 255 255;');
        expect(uiV2Theme).toContain('--ui-v2-surface-neutral: 7 16 27;');
        expect(uiV2Theme).toContain('--ui-v2-surface-elevated: 245 245 245;');
        expect(uiV2Theme).toContain('--ui-v2-text-secondary: 102 102 102;');
        expect(uiV2Theme).toContain('--ui-v2-text-accent: 146 80 255;');
    });

    it('exposes only namespaced Tailwind colors to migrated components', () => {
        expect(tailwindConfig).toContain("'ui-v2-surface-background'");
        expect(tailwindConfig).toContain("'ui-v2-text-primary'");
        expect(tailwindConfig).toContain("'ui-v2-border-subtle'");
        expect(migratedComponents).not.toContain('bg-bg02');
        expect(migratedComponents).not.toContain('bg-primaryBottom');
        expect(migratedComponents).not.toContain('border-secondaryLine');
        expect(migratedComponents).not.toContain('border-primaryPink');
    });

    it('uses the new theme for every token selector entry', () => {
        expect(selectTokenRoute).toContain('const supportsTokenCategories = from === SwapFromPage.Swap;');
        expect(selectTokenRoute).toContain(
            'className="ui-v2 flex h-screen w-full flex-col overflow-hidden bg-ui-v2-surface-background"',
        );
        expect(selectTokenRoute).toContain('className="flex h-11 items-center gap-2 rounded-[22px]');
        expect(selectTokenRoute).toContain('className="flex h-16 w-full items-center gap-2.5 px-4');
    });

    it('keeps tokenized-stock functionality limited to Swap without retaining legacy visual branches', () => {
        expect(selectTokenRoute).toMatch(/supportsTokenCategories\s*\?\s*\(\s*<TokenCategoryTabs/u);
        expect(selectTokenRoute).not.toContain('isUiV2');
        expect(selectTokenRoute).not.toContain('bg-bg02');
        expect(selectTokenRoute).not.toContain('bg-primaryBottom');
        expect(selectTokenRoute).not.toContain('hover:bg-lightBg');
    });
});
