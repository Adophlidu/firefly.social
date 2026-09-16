// @vitest-environment jsdom

import { PolymarketBetType, PredictionPlatform, WatchType } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { BetsActivity } from '#/providers/types/Firefly.js';

vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => null }));
vi.mock('@dimensiondev/ui/DefiUnitedBadge', () => ({ DefiUnitedBadge: () => null }));
vi.mock('@dimensiondev/ui/PredictionPlatformIcon', () => ({ PredictionPlatformIcon: () => null }));
vi.mock('@dimensiondev/ui/ShareButtonWithAnimation', () => ({
    ShareButtonWithAnimationContext: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children?: ReactNode; href: string }) => createElement('a', { href }, children),
}));
vi.mock('#/components/Prediction/PredictionActivityAction.js', () => ({ PredictionActivityAction: () => null }));
vi.mock('#/components/Prediction/PredictionActivityBody.js', () => ({ PredictionActivityBody: () => null }));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: () => null }));
vi.mock('#/components/WalletBaseMoreAction.js', () => ({ WalletBaseMoreAction: () => null }));
vi.mock('#/helpers/getEnsNameFromDisplayInfo.js', () => ({ getEnsNameFromDisplayInfo: () => null }));
vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({ getStampAvatarByProfileId: () => 'wallet-stamp' }));
vi.mock('#/helpers/RouteResolver.js', () => ({ RouteResolver: { betsEventDetail: () => '/bets/event' } }));
vi.mock('#/hooks/useDefiUnitedBadge.js', () => ({ useDefiUnitedBadge: () => ({ data: null }) }));
vi.mock('#/hooks/useIsMyRelatedProfile.js', () => ({ useIsMyRelatedProfile: () => false }));

const { PredictionActivityItem } = await import('#/components/Prediction/PredictionActivityItem.js');

const WALLET_ADDRESS = '0xfeff4780017d1438c50ac0e46d0d36cd7a6d0c0d';

function createActivity(overrides: Partial<BetsActivity> = {}): BetsActivity {
    return {
        asset: '',
        blockNumber: 0,
        blockNumberSort: 0,
        conditionId: 'condition-1',
        conditionOutcomePrices: [],
        conditionOutcomes: [],
        conditionRawData: {},
        displayInfo: {
            id: null,
            handle: null,
            name: null,
            avatar: null,
            type: null,
            socialId: null,
            walletAddress: null,
        },
        endDate: '',
        icon: '',
        image: '',
        outcome: '',
        outcomeIndex: 0,
        owner: WALLET_ADDRESS,
        price: '0',
        proxyWallet: WALLET_ADDRESS,
        side: PolymarketBetType.Buy,
        size: '0',
        slug: '',
        timestamp: 1783814401,
        title: 'Will it rain?',
        transactionHash: '0xhash',
        umaResolutionStatus: 'activated',
        usdcSize: '0',
        volume: '0',
        wallet: WALLET_ADDRESS,
        avgPrice: '0',
        position: '0',
        hasBookmarked: false,
        isLiked: false,
        likeCount: 0,
        platform: PredictionPlatform.Polymarket,
        parent_title: '',
        is_like: false,
        like_count: 0,
        has_bookmarked: false,
        url: 'https://polymarket.com/event/will-it-rain',
        rawData: {} as BetsActivity['rawData'],
        topicId: 'topic-1',
        ...overrides,
    };
}

afterEach(() => {
    cleanup();
});

describe('PredictionActivityItem', () => {
    test('links the trader name and avatar to their X profile for a twitter-linked bettor', () => {
        const activity = createActivity({
            displayInfo: {
                id: 'sujith_god',
                handle: 'sujith_god',
                name: 'sujith_god',
                avatar: 'https://stamp-dev.firefly.land/avatar/x/sujith_god',
                type: WatchType.Twitter,
                socialId: 'sujith_god',
                // Firefly still attaches a wallet address to X-only accounts; it must not win over the linked identity.
                walletAddress: WALLET_ADDRESS,
            },
        });

        const { container } = render(createElement(PredictionActivityItem, { activity }));

        const links = [...container.querySelectorAll('a[href^="/profile/"]')];
        expect(links.length).toBeGreaterThan(0);
        for (const link of links) {
            expect(link.getAttribute('href')).toBe('/profile/x/sujith_god');
        }
    });

    test('falls back to the wallet profile route when there is no linked social identity', () => {
        const activity = createActivity();

        const { container } = render(createElement(PredictionActivityItem, { activity }));

        const link = container.querySelector('a[href^="/profile/"]');
        expect(link?.getAttribute('href')).toBe(`/profile/wallet/${WALLET_ADDRESS}/prediction`);
    });
});
