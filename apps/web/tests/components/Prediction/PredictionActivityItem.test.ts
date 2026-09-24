import { PredictionPlatform } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => null }));
vi.mock('@dimensiondev/ui/DefiUnitedBadge', () => ({ DefiUnitedBadge: () => null }));
vi.mock('@dimensiondev/ui/PredictionPlatformIcon', () => ({ PredictionPlatformIcon: () => null }));
vi.mock('@dimensiondev/ui/ShareButtonWithAnimation', () => ({
    ShareButtonWithAnimationContext: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ href, children }: { href: string; children: ReactNode }) => createElement('a', { href }, children),
}));
vi.mock('#/components/Prediction/PredictionActivityAction.js', () => ({ PredictionActivityAction: () => null }));
vi.mock('#/components/Prediction/PredictionActivityBody.js', () => ({
    PredictionActivityBody: ({ wrapper }: { wrapper: (children: ReactNode) => ReactNode }) =>
        wrapper(createElement('span', null, 'body')),
}));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: () => null }));
vi.mock('#/components/WalletBaseMoreAction.js', () => ({ WalletBaseMoreAction: () => null }));
vi.mock('#/hooks/useDefiUnitedBadge.js', () => ({ useDefiUnitedBadge: () => ({ data: null }) }));
vi.mock('#/hooks/useIsMyRelatedProfile.js', () => ({ useIsMyRelatedProfile: () => false }));

import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const WALLET = '0xe529f6f85fdda396fdf6c604ccc1d52432c0578c';

function createActivity(overrides: Partial<BetsActivity> = {}) {
    return {
        owner: WALLET,
        wallet: WALLET,
        platform: PredictionPlatform.Polymarket,
        timestamp: 1789726642,
        transactionHash: '0xc80fe3ef',
        side: 'buy',
        price: '0.78',
        size: '2.5',
        usdcSize: '1.95',
        conditionId: '',
        outcome: '',
        outcomeIndex: 0,
        ...overrides,
    } as unknown as BetsActivity;
}

function render(activity: BetsActivity) {
    return renderToStaticMarkup(createElement(PredictionActivityItem, { activity }));
}

describe('PredictionActivityItem', () => {
    test('links the body to the event detail page when the activity has a topicId', () => {
        const html = render(createActivity({ topicId: 'lol-ktc-drxc-2026-08-31', isMutil: 1 }));

        expect(html).toContain('<a href="/polymarket/event/lol-ktc-drxc-2026-08-31?type=multi"><span>body</span></a>');
    });

    test('falls back to the activity url when there is no topicId', () => {
        const html = render(createActivity({ url: 'https://polymarket.com/event/lol-ktc-drxc-2026-08-31' }));

        expect(html).toContain('<a href="https://polymarket.com/event/lol-ktc-drxc-2026-08-31"><span>body</span></a>');
    });

    test('renders the body without a link when the trade is not linked to a market', () => {
        // FW-8211: the bets timeline returned a trade with no topicId or url and next/link
        // threw on the undefined href, unmounting the whole profile tab.
        const html = render(createActivity());

        expect(html).toContain('</div><span>body</span></div>');
        expect(html).not.toContain('<a href="undefined"');
        expect(html).not.toMatch(/<a [^>]*><span>body<\/span><\/a>/);
    });
});
