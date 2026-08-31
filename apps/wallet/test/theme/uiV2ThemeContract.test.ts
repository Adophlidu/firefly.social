import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

function readWalletFile(path: string): string {
    return readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8');
}

const uiV2Theme = readWalletFile('src/styles/ui-v2.css');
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
        expect(uiV2Theme).not.toContain('var(--color-');
        expect(uiV2Theme).not.toMatch(/\s--color-/u);
    });

    it('maps the dark palette from the current design system', () => {
        expect(uiV2Theme).toContain('--ui-v2-surface-background: 8 9 10;');
        expect(uiV2Theme).toContain('--ui-v2-surface-base: 20 23 26;');
        expect(uiV2Theme).toContain('--ui-v2-surface-elevated: 34 38 42;');
        expect(uiV2Theme).toContain('--ui-v2-text-primary: 234 237 240;');
        expect(uiV2Theme).toContain('--ui-v2-text-tertiary: 93 100 108;');
        expect(uiV2Theme).toContain('--ui-v2-text-accent: 239 105 172;');
        expect(uiV2Theme).toContain('--ui-v2-text-success: 62 211 151;');
        expect(uiV2Theme).toContain('--ui-v2-border-subtle: 34 38 42;');
    });

    it('keeps the light palette independent from the legacy theme', () => {
        expect(uiV2Theme).toContain('--ui-v2-surface-background: 246 248 250;');
        expect(uiV2Theme).toContain('--ui-v2-surface-neutral: 8 9 10;');
        expect(uiV2Theme).toContain('--ui-v2-surface-elevated: 234 237 240;');
        expect(uiV2Theme).toContain('--ui-v2-text-secondary: 62 69 75;');
        expect(uiV2Theme).toContain('--ui-v2-text-accent: 236 78 157;');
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

    it('opts only the standard Swap selector into the new theme', () => {
        expect(selectTokenRoute).toContain('const supportsTokenCategories = from === SwapFromPage.Swap;');
        expect(selectTokenRoute).toContain("supportsTokenCategories ? 'ui-v2 bg-ui-v2-surface-background' : 'bg-bg02'");
        expect(selectTokenRoute).toMatch(
            /supportsTokenCategories\s*\?\s*'bg-ui-v2-surface-base'\s*:\s*'bg-primaryBottom'/u,
        );
        expect(selectTokenRoute).toContain('isUiV2={supportsTokenCategories}');
        expect(selectTokenRoute).toContain("supportsTokenCategories ? 'gap-2' : 'gap-4'");
    });

    it('keeps legacy selector spacing in the non-v2 branches', () => {
        expect(selectTokenRoute).toContain("isUiV2 ? 'font-mono' : 'gap-1'");
        expect(selectTokenRoute).toContain(": 'gap-3 px-3 py-4 hover:bg-lightBg'");
        expect(selectTokenRoute).toContain(": 'px-3 text-[13px] font-medium leading-[17px] text-main/60'");
    });
});
