import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { TokenEmbedCard, type TokenEmbedCardLinkProps } from '#/post-links/TokenEmbedCard.js';

function StubLink({ children, href, className }: TokenEmbedCardLinkProps) {
    return createElement('a', { href, className }, children);
}

const baseProps = {
    symbol: 'HRMT',
    tokenPageUrl: '/token/HRMT',
    address: '0x1111111111111111111111111111111111111111',
    addressLabel: '0x1111…1111',
    price: '1.00',
    icon: createElement('span', null, 'icon'),
    chart: createElement('span', null, 'chart'),
    LinkComponent: StubLink,
};

describe('TokenEmbedCard', () => {
    test('reserves the market cap row height when marketCap is omitted', () => {
        const html = renderToStaticMarkup(createElement(TokenEmbedCard, baseProps));
        expect(html).toContain('min-h-[52px]');
        expect(html).not.toContain('Market Cap');
    });

    test('pins the market cap row to leading-6 to match the reserved height', () => {
        const html = renderToStaticMarkup(createElement(TokenEmbedCard, { ...baseProps, marketCap: '$12.3M' }));
        expect(html).toContain('min-h-[52px]');
        expect(html).toContain('leading-6');
        expect(html).toContain('$12.3M');
    });
});
