import { describe, expect, it } from 'vitest';

import { parseEntityListPayload } from '#/entityListData.js';

const TOKEN = 'https://firefly.social/token/cex/ethereum';

describe('parseEntityListPayload', () => {
    it('keeps every row field and the ranking flag', () => {
        const data = parseEntityListPayload({
            items: [
                {
                    name: 'Ethereum',
                    href: TOKEN,
                    image: 'https://example.com/eth.png',
                    subtitle: 'ETH',
                    value: '$1,807',
                    change: '+0.3%',
                    trend: 'up',
                },
            ],
            title: 'Trending',
            ranked: true,
        });
        expect(data).toEqual({
            items: [
                {
                    name: 'Ethereum',
                    href: TOKEN,
                    image: 'https://example.com/eth.png',
                    subtitle: 'ETH',
                    value: '$1,807',
                    change: '+0.3%',
                    trend: 'up',
                },
            ],
            title: 'Trending',
            ranked: true,
        });
    });

    it('drops links that are not a recognised firefly.social page, and keeps the row', () => {
        const data = parseEntityListPayload({
            items: [
                { name: 'Off-site', href: 'https://evil.example/?q=secret' },
                { name: 'Lookalike', href: 'https://firefly.social.evil.example/token/cex/ethereum' },
                { name: 'Unknown route', href: 'https://firefly.social/settings' },
                { name: 'Script', href: 'javascript:alert(1)' },
            ],
        });
        expect(data?.items.map((item) => item.href)).toEqual([undefined, undefined, undefined, undefined]);
        expect(data?.items).toHaveLength(4);
    });

    it('drops non-https images, unknown trends and nameless rows', () => {
        const data = parseEntityListPayload({
            items: [{ name: 'A', image: 'http://example.com/a.png', trend: 'sideways' }, { name: '  ' }, 'B'],
        });
        // toEqual ignores the undefined fields, so this also asserts image and trend were dropped.
        expect(data?.items).toEqual([{ name: 'A' }]);
    });

    it('caps the list at ten rows and defaults ranked to false', () => {
        const items = Array.from({ length: 14 }, (_, index) => ({ name: `#${index}` }));
        const data = parseEntityListPayload({ items, ranked: 'yes' });
        expect(data?.items).toHaveLength(10);
        expect(data?.ranked).toBe(false);
    });

    it('returns null without a usable row', () => {
        expect(parseEntityListPayload({ items: [] })).toBeNull();
        expect(parseEntityListPayload({})).toBeNull();
    });
});
