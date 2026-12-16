import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { WalletAddressesHoverCard } from '#/WalletAddressesHoverCard.js';

vi.mock('@dimensiondev/assets/evm.svg', () => ({
    default: (props: Record<string, unknown>) => createElement('svg', { ...props, 'data-icon': 'evm' }),
}));
vi.mock('@dimensiondev/assets/solana-gradient.svg', () => ({
    default: (props: Record<string, unknown>) => createElement('svg', { ...props, 'data-icon': 'solana-gradient' }),
}));
vi.mock('@dimensiondev/assets/solana.svg', () => ({
    default: (props: Record<string, unknown>) => createElement('svg', { ...props, 'data-icon': 'solana-mono' }),
}));
vi.mock('@tippyjs/react', () => ({
    default: ({ content, children }: { content: ReactNode; children: ReactNode }) =>
        createElement('div', null, children, createElement('div', { 'data-popover': true }, content)),
}));

const EVM_ADDRESS = '0xe52900000000000000000000000000000000578c';
const SOLANA_ADDRESS = '5gyK111111111111111111111111111111111111pNaL';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOLANA_GRADIENT_SVG = readFileSync(resolve(__dirname, '../../assets/solana-gradient.svg'), 'utf8');

describe('WalletAddressesHoverCard', () => {
    it('renders nothing when neither address is provided', () => {
        expect(renderToStaticMarkup(createElement(WalletAddressesHoverCard, { label: 'Wallet addresses' }))).toBe('');
    });

    it('uses the unframed gradient Solana icon alongside the EVM icon', () => {
        const html = renderToStaticMarkup(
            createElement(WalletAddressesHoverCard, {
                evmAddress: EVM_ADDRESS,
                solanaAddress: SOLANA_ADDRESS,
                label: 'Wallet addresses',
            }),
        );

        expect(html).toContain('data-icon="evm"');
        expect(html).toContain('data-icon="solana-gradient"');
        expect(html).not.toContain('data-icon="solana-mono"');
        expect(html).toContain(`title="${EVM_ADDRESS}"`);
        expect(html).toContain(`title="${SOLANA_ADDRESS}"`);
    });

    it('omits the missing chain row when only one address is provided', () => {
        const html = renderToStaticMarkup(
            createElement(WalletAddressesHoverCard, {
                solanaAddress: SOLANA_ADDRESS,
                label: 'Wallet addresses',
            }),
        );

        expect(html).not.toContain('data-icon="evm"');
        expect(html).toContain('data-icon="solana-gradient"');
    });

    it('ships solana-gradient.svg as a 20x20 mark with the Solana linear gradient and no background shape', () => {
        expect(SOLANA_GRADIENT_SVG).toContain('viewBox="0 0 20 20"');
        expect(SOLANA_GRADIENT_SVG).not.toMatch(/<(circle|rect)\b/);
        expect(SOLANA_GRADIENT_SVG).not.toContain('currentColor');

        const gradientId = SOLANA_GRADIENT_SVG.match(/<linearGradient[^>]*\bid="([^"]+)"/)?.[1];
        expect(gradientId).toBeTruthy();

        const pathFills = [...SOLANA_GRADIENT_SVG.matchAll(/<path[^>]*\bfill="([^"]+)"/g)].map((match) => match[1]);
        expect(pathFills).toEqual([`url(#${gradientId})`, `url(#${gradientId})`, `url(#${gradientId})`]);
        expect(SOLANA_GRADIENT_SVG).toContain('stop-color="#00FFA3"');
        expect(SOLANA_GRADIENT_SVG).toContain('stop-color="#DC1FFF"');
    });
});
