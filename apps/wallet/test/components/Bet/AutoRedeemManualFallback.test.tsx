/// @vitest-environment jsdom

import type { PolymarketPositionV2 } from '@dimensiondev/types/firefly';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ReactNode, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { History } from '#/components/Bet/History.js';
import { PositionCard } from '#/components/Bet/PositionCard.js';
import { SettleResolvedMarketsSection } from '#/components/Bet/SettleResolvedMarketsSection.js';
import type { PolymarketAccountData, PolymarketPosition } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

const endpointMocks = vi.hoisted(() => ({
    getPolymarketPositions: vi.fn(),
}));

vi.mock('@dimensiondev/assets/bet-history-empty.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/warn.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: vi.fn().mockResolvedValue(undefined) },
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('wagmi', () => ({ useConfig: () => ({}) }));
vi.mock('#/components/Bet/AutoRedeemDialog.js', () => ({ AutoRedeemDialog: () => null }));
vi.mock('#/components/Bet/PositionClaimModal.js', () => ({
    PositionClaimModal: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));
vi.mock('#/components/Bet/PositionShare.js', () => ({ PositionShareSheet: () => null }));
vi.mock('#/components/Bet/PositionShareEntrance.js', () => ({ PositionShareEntrance: () => null }));
vi.mock('#/components/Image.js', () => ({ Image: () => null }));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: () => null }));
vi.mock('#/helpers/getCookies.js', () => ({ useLocale: () => 'en' }));
vi.mock('#/helpers/polymarketShareImage.js', () => ({ getPositionShareImagePayload: () => null }));
vi.mock('#/hooks/usePolymarketShareIdentity.js', () => ({ usePolymarketShareIdentity: () => null }));
vi.mock('#/hooks/useSignMessageWithPrivy.js', () => ({ useSignMessageWithPrivy: () => vi.fn() }));
vi.mock('#/providers/polymarket/gamma.js', () => ({
    polymarketGammaEndpoint: {
        getMarketBySlug: vi.fn().mockResolvedValue({ ok: false }),
        getEventBySlug: vi.fn().mockResolvedValue({ ok: false }),
    },
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getPolymarketPositions: endpointMocks.getPolymarketPositions,
    }),
}));

const PROXY = '0x00000000000000000000000000000000000000aa';
const ACCOUNT_KEY = getPolymarketAccountQueryOptions().queryKey;
const PROCEEDS_KEY = ['polymarket-claimable-proceeds', PROXY];
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
const originalGetAnimations = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;

function makeAccount(autoRedeemEnabled: boolean): PolymarketAccountData {
    return {
        address: '0x00000000000000000000000000000000000000bb',
        proxyAddress: PROXY,
        depositAddress: PROXY,
        auto_redeem_enabled: autoRedeemEnabled,
    };
}

function makeWinningV2Position(): PolymarketPositionV2 {
    return {
        proxyWallet: PROXY,
        asset: '1001',
        conditionId: '0xwin',
        size: 31.1567,
        avgPrice: 0.3071,
        initialValue: 9.57,
        currentValue: 31.1567,
        cashPnl: 21.5867,
        percentPnl: 225.5663,
        totalBought: 31.1567,
        realizedPnl: 0,
        percentRealizedPnl: 0,
        curPrice: 1,
        redeemable: true,
        mergeable: false,
        title: 'Leo Team vs Donstu Esports',
        slug: 'cs2-leo2-don-2026-12-10',
        icon: '',
        eventSlug: 'cs2-leo2-don-2026-12-10',
        outcome: 'Donstu Esports',
        outcomeIndex: 1,
        oppositeOutcome: 'Leo Team',
        oppositeAsset: '1000',
        endDate: '2026-12-10',
        negativeRisk: false,
    };
}

function makeLosingV2Position(): PolymarketPositionV2 {
    return {
        proxyWallet: PROXY,
        asset: '1002',
        conditionId: '0xloss',
        size: 18.5961,
        avgPrice: 0.5199,
        initialValue: 9.67,
        currentValue: 0,
        cashPnl: -9.67,
        percentPnl: -100,
        totalBought: 18.5961,
        realizedPnl: 0,
        percentRealizedPnl: 0,
        curPrice: 0,
        redeemable: true,
        mergeable: false,
        title: 'FUT Esports vs Natus Vincere',
        slug: 'cs2-fut-navi-2026-12-10',
        icon: '',
        eventSlug: 'cs2-fut-navi-2026-12-10',
        outcome: 'FUT Esports',
        outcomeIndex: 0,
        oppositeOutcome: 'Natus Vincere',
        oppositeAsset: '1003',
        endDate: '2026-12-10',
        negativeRisk: false,
    };
}

function makeWinningLegacyPosition(): PolymarketPosition {
    return {
        is_closed: false,
        negRisk: false,
        isClaimable: true,
        isWin: true,
        event_slugs: ['cs2-leo2-don-2026-12-10'],
        cur_price: 1,
        title: 'Leo Team vs Donstu Esports',
        image: '',
        offset: 1,
        closed_time: 0,
        conditionId: '0xwin',
        vote_status: 'Donstu Esports',
        resolvedResult: 'Donstu Esports',
        umaResolutionStatus: 'resolved',
        umaResolutionStatuses: [],
        wallet: PROXY,
        tokenId: '1001',
        Id: '1001',
        shares: 31.1567,
        total_buy: 31.1567,
        avg_price: 0.3071,
        notfill_pnl: 0,
        fill_pnl: 0,
        pnl: 21.5867,
        pnl_rate: 2.2556,
        marketSlug: 'cs2-leo2-don-2026-12-10',
    };
}

describe('manual claim and close fallback with auto-redeem enabled', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.loadAndActivate({ locale: 'en', messages: {} });
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            writable: true,
            value: (query: string) => ({
                matches: true,
                media: query,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            }),
        });
        Object.defineProperty(Element.prototype, 'getAnimations', {
            configurable: true,
            writable: true,
            value: () => [],
        });
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
        vi.unstubAllGlobals();
        if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
        else Reflect.deleteProperty(window, 'matchMedia');
        if (originalGetAnimations) Object.defineProperty(Element.prototype, 'getAnimations', originalGetAnimations);
        else Reflect.deleteProperty(Element.prototype, 'getAnimations');
    });

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        queryClient.setQueryData(ACCOUNT_KEY, makeAccount(true));
        endpointMocks.getPolymarketPositions.mockReset();
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('keeps SettleResolvedMarketsSection visible when auto-redeem is enabled and winning positions remain', async () => {
        queryClient.setQueryData(PROCEEDS_KEY, [makeWinningV2Position()]);

        await act(async () => {
            root.render(
                <QueryClientProvider client={queryClient}>
                    <I18nProvider i18n={i18n}>
                        <Suspense fallback={null}>
                            <SettleResolvedMarketsSection proxyAddress={PROXY} />
                        </Suspense>
                    </I18nProvider>
                </QueryClientProvider>,
            );
        });

        expect(container.textContent).toContain('Claim proceeds');
        expect(container.textContent).toContain('Claim');
    });

    it('keeps PositionCard Claim winnings button visible when auto-redeem is enabled', async () => {
        await act(async () => {
            root.render(
                <QueryClientProvider client={queryClient}>
                    <I18nProvider i18n={i18n}>
                        <PositionCard position={makeWinningLegacyPosition()} />
                    </I18nProvider>
                </QueryClientProvider>,
            );
        });

        expect(container.textContent).toContain('Claim winnings');
    });

    it('keeps Close all the losses visible when auto-redeem is enabled and hides the Enable Auto Redeem pill inside', async () => {
        endpointMocks.getPolymarketPositions.mockImplementation(async (_wallet: string, opts: { status: string }) =>
            opts.status === 'REDEEMABLE'
                ? { positions: [makeLosingV2Position()], nextCursor: null }
                : { positions: [], nextCursor: null },
        );

        await act(async () => {
            root.render(
                <QueryClientProvider client={queryClient}>
                    <I18nProvider i18n={i18n}>
                        <Suspense fallback={null}>
                            <History />
                        </Suspense>
                    </I18nProvider>
                </QueryClientProvider>,
            );
        });
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 20));
        });

        const closeAllButton = Array.from(container.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Close all the losses'),
        );
        expect(closeAllButton).not.toBeUndefined();

        await act(async () => {
            closeAllButton!.click();
            await new Promise((resolve) => setTimeout(resolve, 20));
        });

        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain('Close losses');
        expect(dialog?.textContent).not.toContain('Enable Auto Redeem');
    });

    it('shows the Enable Auto Redeem pill inside CloseLossesDialog when auto-redeem is disabled', async () => {
        queryClient.setQueryData(ACCOUNT_KEY, makeAccount(false));
        endpointMocks.getPolymarketPositions.mockImplementation(async (_wallet: string, opts: { status: string }) =>
            opts.status === 'REDEEMABLE'
                ? { positions: [makeLosingV2Position()], nextCursor: null }
                : { positions: [], nextCursor: null },
        );

        await act(async () => {
            root.render(
                <QueryClientProvider client={queryClient}>
                    <I18nProvider i18n={i18n}>
                        <Suspense fallback={null}>
                            <History />
                        </Suspense>
                    </I18nProvider>
                </QueryClientProvider>,
            );
        });
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 20));
        });

        const closeAllButton = Array.from(container.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Close all the losses'),
        );
        expect(closeAllButton).not.toBeUndefined();

        await act(async () => {
            closeAllButton!.click();
            await new Promise((resolve) => setTimeout(resolve, 20));
        });

        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain('Enable Auto Redeem');
    });
});
