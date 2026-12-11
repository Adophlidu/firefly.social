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

function parseRgbTokens(selectorPattern: RegExp): Record<string, [number, number, number]> {
    const block = uiV2ThemeWithoutComments.match(selectorPattern)?.[1] ?? '';
    const tokens: Record<string, [number, number, number]> = {};
    for (const match of block.matchAll(/(--ui-v2-[a-z-]+)\s*:\s*(\d+)\s+(\d+)\s+(\d+)\s*;/gu)) {
        const [, name, r, g, b] = match;
        tokens[name] = [Number(r), Number(g), Number(b)];
    }
    return tokens;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
    const toLinear = (channel: number) => {
        const s = channel / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
    const lumA = relativeLuminance(a);
    const lumB = relativeLuminance(b);
    return (Math.max(lumA, lumB) + 0.05) / (Math.min(lumA, lumB) + 0.05);
}

const lightTokens = parseRgbTokens(/^\.ui-v2\s*\{([^}]*)\}/mu);
const darkTokens = parseRgbTokens(/^\.dark \.ui-v2\s*\{([^}]*)\}/mu);

describe('wallet UI v2 theme contract', () => {
    it('keeps the new palette scoped and independent from legacy variables', () => {
        expect(uiV2Theme).toContain('.ui-v2 {');
        expect(uiV2Theme).toContain('.dark .ui-v2 {');
        expect(uiV2ThemeWithoutComments).not.toContain('var(--color-');
        expect(uiV2ThemeWithoutComments).not.toMatch(/\s--color-/u);
    });

    it('maps the dark palette from the current design system', () => {
        expect(darkTokens['--ui-v2-surface-background']).toEqual([3, 3, 3]);
        expect(darkTokens['--ui-v2-surface-base']).toEqual([23, 23, 23]);
        expect(darkTokens['--ui-v2-surface-elevated']).toEqual([36, 36, 36]);
        expect(darkTokens['--ui-v2-text-primary']).toEqual([245, 245, 245]);
        expect(darkTokens['--ui-v2-text-tertiary']).toEqual([129, 129, 129]);
        expect(darkTokens['--ui-v2-text-accent']).toEqual([146, 80, 255]);
        expect(darkTokens['--ui-v2-text-success']).toEqual([61, 194, 51]);
        expect(darkTokens['--ui-v2-border-subtle']).toEqual([48, 48, 48]);
        expect(darkTokens['--ui-v2-action-neutral']).toEqual([245, 245, 245]);
        expect(darkTokens['--ui-v2-text-on-primary']).toEqual([3, 3, 3]);
    });

    it('keeps the light palette independent from the legacy theme', () => {
        expect(lightTokens['--ui-v2-surface-background']).toEqual([246, 248, 250]);
        expect(lightTokens['--ui-v2-surface-neutral']).toEqual([7, 16, 27]);
        expect(lightTokens['--ui-v2-surface-elevated']).toEqual([234, 237, 240]);
        expect(lightTokens['--ui-v2-text-secondary']).toEqual([102, 102, 102]);
        expect(lightTokens['--ui-v2-text-accent']).toEqual([146, 80, 255]);
        expect(lightTokens['--ui-v2-action-neutral']).toEqual([7, 16, 27]);
        expect(lightTokens['--ui-v2-text-on-primary']).toEqual([255, 255, 255]);
    });

    it('keeps the three surface levels apart in both themes', () => {
        // Cards and search fields are surface-base on surface-background, and their hover is
        // surface-elevated: two equal levels make them invisible (FW-8472).
        for (const tokens of [lightTokens, darkTokens]) {
            const levels = [
                tokens['--ui-v2-surface-background'],
                tokens['--ui-v2-surface-base'],
                tokens['--ui-v2-surface-elevated'],
            ].map((token) => token.join(' '));
            expect(new Set(levels).size).toBe(levels.length);
        }
    });

    it('keeps text readable on paired neutral and surface fills in both themes', () => {
        const pairs: Array<[string, string]> = [
            ['--ui-v2-text-on-primary', '--ui-v2-action-neutral'],
            ['--ui-v2-text-inverse', '--ui-v2-surface-neutral'],
            ['--ui-v2-text-primary', '--ui-v2-surface-background'],
            ['--ui-v2-text-primary', '--ui-v2-surface-base'],
            ['--ui-v2-text-primary', '--ui-v2-surface-elevated'],
        ];

        for (const tokens of [lightTokens, darkTokens]) {
            for (const [fg, bg] of pairs) {
                expect(tokens[fg]).toBeDefined();
                expect(tokens[bg]).toBeDefined();
                expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
            }
        }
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
