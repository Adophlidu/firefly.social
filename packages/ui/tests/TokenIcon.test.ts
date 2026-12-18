import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import { TokenIcon } from '#/TokenIcon.js';

// The chain tiles are SVGR components in the apps; vitest loads them as data URLs, so stand in a marker.
vi.mock('#/SquareChainIcon.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/SquareChainIcon.js')>()),
    SquareChainIcon: ({ chainId }: { chainId: number }) => createElement('span', { 'data-square-chain': chainId }),
}));

const ADDRESS = '0x1111111111111111111111111111111111111111';

describe('TokenIcon', () => {
    test('looks the logo up by chain and address when no icon is given', () => {
        const html = renderToStaticMarkup(createElement(TokenIcon, { chainId: 1, address: ADDRESS, name: 'Apple' }));

        expect(html).toContain(`stamp.firefly.land/logo/1/${ADDRESS}`);
    });

    test('uses the square chain tile as the badge when the chain has one', () => {
        const html = renderToStaticMarkup(
            createElement(TokenIcon, { chainId: 8453, icon: 'https://example.com/a.png', name: 'A' }),
        );

        expect(html).toContain('data-square-chain="8453"');
        expect(html).not.toContain('alt="Blockchain: 8453"');
        expect(html).not.toContain('bg-white p-px');
    });

    test('keeps the round badge for chains without a square tile', () => {
        // Gnosis has no squircle in the Foundations set.
        const html = renderToStaticMarkup(
            createElement(TokenIcon, { chainId: 100, icon: 'https://example.com/a.png', name: 'A' }),
        );

        expect(html).not.toContain('data-square-chain');
        expect(html).toContain('rounded-full bg-white p-px');
    });
});
