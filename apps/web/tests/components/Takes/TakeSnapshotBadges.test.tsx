// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import type { TakePolymarketBadgeEvent } from '#/components/Takes/TakePolymarketSnapshotPill.js';
import { TakeSnapshotBadge } from '#/components/Takes/TakeSnapshotBadge.js';
import { buildLpt1PositionAttributes, buildLpt1ReplyTags } from '#/helpers/lpt1.js';
import { fireflyPositionAttribute, type Ltp1FireflyPosition } from '#/helpers/takes/fireflyPosition.js';
import type { TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function postWith(position: Ltp1FireflyPosition): Post {
    return { metadata: { attributes: [fireflyPositionAttribute(position)], tags: [] } } as unknown as Post;
}

function pills(container: HTMLElement) {
    // TakePositionPill renders its text in an inner truncating span.
    return Array.from(container.querySelectorAll(':scope > span')).map((pill) => pill.textContent);
}

const BTC: TakeBadgeTarget = { family: 'perps', coin: 'BTC' };
const ETH: TakeBadgeTarget = { family: 'perps', coin: 'ETH' };
const token = (symbol: string): TakeBadgeTarget => ({ family: 'token', chainId: 1, address: null, symbol });
const EVENT: TakeBadgeTarget = { family: 'polymarket', eventId: '1', markets: [{ id: '1', conditionId: '0xabc' }] };

afterEach(cleanup);

describe('snapshot badges use the live badge format', () => {
    test('a perps snapshot is one `{leverage}x Long|Short - $value` pill', () => {
        const long = render(
            <TakeSnapshotBadge
                target={BTC}
                post={postWith({ schema: 1, kind: 'perps', coin: 'BTC', leverage: 10, side: 'long', usdValue: 5000.4 })}
            />,
        );
        expect(pills(long.container)).toEqual(['10x Long - $5,000']);
        cleanup();

        const short = render(
            <TakeSnapshotBadge
                target={ETH}
                post={postWith({ schema: 1, kind: 'perps', coin: 'ETH', leverage: 3, side: 'short', usdValue: 0.456 })}
            />,
        );
        expect(pills(short.container)).toEqual(['3x Short - $0.46']);
    });

    test('a token snapshot worth $1+ is one `$value` pill', () => {
        const { container } = render(
            <TakeSnapshotBadge
                target={token('USDC')}
                post={postWith({ schema: 1, kind: 'token', symbol: 'usdc', amount: 8000, usdValue: 8000 })}
            />,
        );
        expect(pills(container)).toEqual(['$8,000']);
    });

    test('a token snapshot under $1 is one rounded `{amount} {SYMBOL}` pill', () => {
        const { container } = render(
            <TakeSnapshotBadge
                target={token('BNB')}
                post={postWith({
                    schema: 1,
                    kind: 'token',
                    symbol: 'bnb',
                    amount: 0.001688170042963695,
                    usdValue: 0.98,
                })}
            />,
        );
        expect(pills(container)).toEqual(['0.001688 BNB']);
        expect(container.querySelector('.bg-lightBg')).not.toBeNull();
    });

    test('a dust token snapshot renders nothing', () => {
        const { container } = render(
            <TakeSnapshotBadge
                target={token('X')}
                post={postWith({ schema: 1, kind: 'token', symbol: 'X', amount: 1, usdValue: 0.001 })}
            />,
        );
        expect(container.textContent).toBe('');
    });

    test('a Polymarket snapshot keeps its team pill and shares the dollar formatter', () => {
        const position = { conditionId: '0xabc', outcome: 'Over', outcomeIndex: 0, shares: 2, price: 0.2 };
        const post = {
            metadata: {
                tags: buildLpt1ReplyTags(position),
                attributes: buildLpt1PositionAttributes(position),
            },
        } as unknown as Post;
        const { container } = render(<TakeSnapshotBadge post={post} target={EVENT} />);
        expect(container.textContent).toBe('Over - $0.40');
        expect(container.querySelector<HTMLElement>('[style]')?.style.color).toBe('rgb(61, 194, 51)');
    });

    test('a snapshot of another family, or about something else, renders nothing', () => {
        const post = postWith({ schema: 1, kind: 'perps', coin: 'BTC', leverage: 10, side: 'long', usdValue: 5000 });
        for (const target of [token('BTC'), EVENT, ETH, null]) {
            const { container } = render(<TakeSnapshotBadge post={post} target={target} />);
            expect(container.textContent, JSON.stringify(target)).toBe('');
            cleanup();
        }
    });

    test('a Polymarket snapshot names its market from the event it is given', () => {
        const position = { conditionId: '0xabc', outcome: 'Yes', outcomeIndex: 0, shares: 10, price: 0.5 };
        const post = {
            metadata: {
                tags: buildLpt1ReplyTags(position),
                attributes: buildLpt1PositionAttributes(position),
            },
        } as unknown as Post;
        const event = {
            markets: [{ id: '1', conditionId: '0xabc', title: 'Will it rain?', outcomes: [{ label: 'Yes' }] }],
        } as unknown as TakePolymarketBadgeEvent;
        const { container } = render(<TakeSnapshotBadge post={post} target={EVENT} event={event} />);
        expect(pills(container.firstElementChild as HTMLElement)).toEqual(['Will it rain?', 'Yes - $5']);
    });
});
