import { i18n } from '@lingui/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { StockTokenItem } from '#/components/SwapUI/TokenSelector/StockTokenItem.js';

vi.mock('#/components/Image.js', () => ({
    Image: () => <span data-testid="issuer-logo" />,
}));
vi.mock('#/components/TokenIcon.js', () => ({
    TokenIcon: ({ badgeSize, badgeClassName }: { badgeSize?: number; badgeClassName?: string }) => (
        <span data-testid="token-icon" data-badge-size={badgeSize} data-badge-class={badgeClassName} />
    ),
}));

const baseToken = {
    id: '1:0x1234567890abcdef',
    symbol: 'SPCX',
    name: 'SPCX',
    networkName: 'Ethereum',
    issuer: 'Dinari',
    address: '0x1234567890abcdef',
};

beforeAll(() => {
    i18n.load('en', {});
    i18n.activate('en');
});

describe('StockTokenItem accessibility', () => {
    it('announces the visible owned balance and USD value', () => {
        const html = renderToStaticMarkup(
            <StockTokenItem
                token={{ ...baseToken, isOwned: true, balance: '2.5', usdValue: '8.75' }}
                onSelect={() => undefined}
            />,
        );

        expect(html).toContain(
            'aria-label="SPCX, SPCX, Ethereum, Dinari, 0x1234...cdef, Balance 2.5 SPCX; value $8.75"',
        );
        expect(html).toContain('font-mono');
        expect(html).toContain('leading-[22px]');
        expect(html).toContain('class="shrink-0 font-mono">0x1234...cdef');
        expect(html).toContain('data-badge-size="14"');
        expect(html).toContain('ui-v2-token-badge');
    });

    it('announces the visible market cap and 24-hour change', () => {
        const html = renderToStaticMarkup(
            <StockTokenItem
                token={{ ...baseToken, isOwned: false, marketCapUsd: '3500000', priceChange24h: '-0.64' }}
                onSelect={() => undefined}
            />,
        );

        expect(html).toContain(
            'aria-label="SPCX, SPCX, Ethereum, Dinari, 0x1234...cdef, Market cap $3.5M; 24-hour change -0.64%"',
        );
        expect(html).toContain('text-ui-v2-text-danger');
        expect(html).not.toContain('dark:text-[#FF6976]');
    });
});
