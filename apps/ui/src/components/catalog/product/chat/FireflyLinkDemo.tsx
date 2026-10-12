'use client';

import { FireflyLink, type FireflyLinkDisplay, type FireflyLinkTarget } from '@dimensiondev/ui/FireflyLink';
import { memo } from 'react';

/** An agent reply with plain markdown links to firefly.social; Telegram shows the same text as ordinary links. */
export const FIREFLY_LINK_SAMPLE = `[Vitalik Buterin](https://firefly.social/profile/farcaster/vitalik.eth) is betting on [Presidential Election Winner 2028](https://firefly.social/polymarket/event/presidential-election-winner-2028) while [ETH](https://firefly.social/token/cex/ethereum) trades flat.

- Biggest trader: [swisstony](https://firefly.social/polymarket/profile/0x204f72f35326db932158cba6adff0b9a1da95e14)
- Where it was discussed: **[/base](https://firefly.social/club/farcaster/base)**
- Hedge with [ETH perps](https://firefly.social/perpetuals/ETH) or browse [politics markets](https://firefly.social/predictions/category/politics).
- A bare link: https://firefly.social/token/cex/bitcoin
- Not a Firefly page, stays a normal link: [Polymarket](https://polymarket.com/event/presidential-election-winner-2028)
`;

/** One live link per kind, with the link text an agent would write. Module constants keep identities stable. */
const LIVE_LINKS: ReadonlyArray<{ label: string; text: string; target: FireflyLinkTarget }> = [
    {
        label: 'profile · farcaster',
        text: 'Vitalik',
        target: { kind: 'profile', source: 'farcaster', handle: 'vitalik.eth' },
    },
    { label: 'profile · bsky', text: 'Jay', target: { kind: 'profile', source: 'bsky', handle: 'jay.bsky.team' } },
    {
        label: 'profile · lens (no lookup)',
        text: 'Stani',
        target: { kind: 'profile', source: 'lens', handle: 'stani' },
    },
    {
        label: 'profile · x (no lookup)',
        text: 'Vitalik on X',
        target: { kind: 'profile', source: 'x', handle: 'VitalikButerin' },
    },
    {
        label: 'post · farcaster',
        text: 'this cast',
        target: { kind: 'post', source: 'farcaster', id: '0x7a95106ba6368c3359cf995a0d721d6e0ad7d063' },
    },
    { label: 'club · farcaster', text: '/base', target: { kind: 'club', source: 'farcaster', id: 'base' } },
    {
        label: 'wallet',
        text: 'this wallet',
        target: { kind: 'wallet', address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', chain: 'evm' },
    },
    {
        label: 'prediction',
        text: '2028 election market',
        target: { kind: 'prediction', platform: 'polymarket', id: 'presidential-election-winner-2028', multi: false },
    },
    {
        label: 'prediction trader',
        text: 'swisstony',
        target: {
            kind: 'predictionTrader',
            platform: 'polymarket',
            address: '0x204f72f35326db932158cba6adff0b9a1da95e14',
        },
    },
    { label: 'token · cex', text: 'ETH', target: { kind: 'token', market: 'cex', coingeckoId: 'ethereum' } },
    {
        label: 'token · dex',
        text: 'WETH on Base',
        target: { kind: 'token', market: 'dex', chainId: 8453, address: '0x4200000000000000000000000000000000000006' },
    },
    { label: 'perps', text: 'BTC perps', target: { kind: 'perps', coin: 'BTC' } },
    {
        label: 'tx',
        text: 'the swap',
        target: {
            kind: 'tx',
            chainId: 1,
            hash: '0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b',
        },
    },
    {
        label: 'article',
        text: 'the article',
        target: { kind: 'article', id: 'PRAG1TKu4T5lvTKTUJrdFkqnciA-OGGsnG01fOd_KEU' },
    },
    { label: 'search', text: 'search "vitalik"', target: { kind: 'search', type: 'users', query: 'vitalik' } },
    {
        label: 'prediction category',
        text: 'NBA markets',
        target: { kind: 'predictionCategory', slugs: ['sports', 'nba'] },
    },
];

export const FireflyLinkKindsDemo = memo(function FireflyLinkKindsDemo() {
    return (
        <div className="grid w-full grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-2 text-sm">
            {LIVE_LINKS.map(({ label, text, target }) => (
                <div key={label} className="contents">
                    <span className="font-mono text-xs text-second">{label}</span>
                    <span className="min-w-0 text-main">
                        <FireflyLink target={target} label={text} />
                    </span>
                </div>
            ))}
        </div>
    );
});

const PROFILE: FireflyLinkTarget = { kind: 'profile', source: 'farcaster', handle: 'vitalik.eth' };
const PROFILE_DISPLAY: FireflyLinkDisplay = {
    primary: 'Vitalik Buterin',
    secondary: '@vitalik.eth',
    image: 'https://media.firefly.land/lens/126a045e-f7bb-44cc-80b1-2bd63ce9be58.png',
};

export const FireflyLinkStatesDemo = memo(function FireflyLinkStatesDemo() {
    return (
        <div className="flex w-full flex-col gap-2 text-sm text-main">
            <p>
                Hydrated: <FireflyLink target={PROFILE} label="Vitalik" display={PROFILE_DISPLAY} /> posted.
            </p>
            <p>
                Pending (link text): <FireflyLink target={PROFILE} label="Vitalik" display={null} pending /> posted.
            </p>
            <p>
                Failed / no lookup: <FireflyLink target={PROFILE} label="Vitalik" display={null} /> posted.
            </p>
            <p>
                Bare URL, no link text: <FireflyLink target={PROFILE} display={null} /> posted.
            </p>
            <p className="text-lg">
                Scales with text: <FireflyLink target={PROFILE} display={PROFILE_DISPLAY} /> posted.
            </p>
        </div>
    );
});
