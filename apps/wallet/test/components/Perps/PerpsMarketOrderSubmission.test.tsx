/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsOrderIntentPage } from '#/components/Perps/PerpsOrderIntentPage.js';
import { publishPerpsPageMarket } from '#/helpers/perpsPageMarketSync.js';
import { PERPS_FEE_CONFIG_FALLBACK } from '#/helpers/perpsFeeConfig.js';

const mocks = vi.hoisted(() => {
    const order = vi.fn();
    return {
        order,
        client: { createExchangeClient: () => ({ order }) },
        assetCtx: { midPx: '100' as string | null, markPx: '110' as string | undefined },
        error: vi.fn(),
        navigate: vi.fn(),
        stale: vi.fn(() => false),
        accountMode: {
            isChecking: false,
            requirement: 'allowed',
            pendingBuilderFee: undefined as { feeRate: string; approve: () => Promise<void> } | undefined,
        },
    };
});

vi.mock('@dimensiondev/constants/static', () => ({ PRIVY_CONNECTOR_ID: 'privy' }));
vi.mock('@dimensiondev/perps-react', () => ({
    usePerpsClient: () => mocks.client,
    perpsAccountQueryOptions: () => ({
        queryKey: ['account'],
        queryFn: async () => ({ assetPositions: [] }),
        initialData: { assetPositions: [] },
        staleTime: Infinity,
    }),
    perpsOpenOrdersQueryOptions: () => ({
        queryKey: ['open-orders'],
        queryFn: async () => [],
        initialData: [],
        staleTime: Infinity,
    }),
}));
vi.mock('#/hooks/perps/usePerpsWalletClient.js', () => ({ usePerpsWalletClient: () => ({ data: {} }) }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('sonner', () => ({ toast: { error: mocks.error, success: vi.fn() } }));
vi.mock('#/components/Perps/PerpsPoweredBy.js', () => ({ PerpsPoweredBy: () => null }));
vi.mock('#/components/Perps/PerpsAccountModeGuard.js', () => ({ usePerpsAccountMode: () => mocks.accountMode }));
vi.mock('#/components/Perps/usePerpsAccountValueStream.js', () => ({ usePerpsAccountValueStream: vi.fn() }));
vi.mock('#/components/Perps/useUnifiedCrossMargin.js', () => ({
    useUnifiedCrossMargin: () => ({ accountValue: '1000', maintenanceMargin: '0' }),
}));
vi.mock('#/components/Perps/usePerpsMarketData.js', () => ({
    usePerpsMarketData: () => ({
        activeAssetData: {
            availableToTrade: ['1000', '1000'],
            leverage: { type: 'isolated', value: 10 },
        },
        coinInfo: { name: 'BTC', index: 0, szDecimals: 3, maxLeverage: 20, assetCtx: mocks.assetCtx },
        dex: '',
        rawCoin: 'BTC',
        isMarketDataFresh: mocks.stale,
    }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useCachedEvmAddress: () => '0x0000000000000000000000000000000000000001',
}));
vi.mock('#/hooks/useTotalBalance.js', () => ({
    useTotalBalance: () => ({ data: '100' }),
}));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({
        total: '0',
        perAccount: { tokens: '0', predictions: '0', perps: '0' },
        withdrawable: { tokens: '0', predictions: '0', perps: '0' },
        isLoading: false,
        loading: { tokens: false, predictions: false, perps: false },
        hasError: { tokens: false, predictions: false, perps: false },
        activated: { tokens: true, predictions: false, perps: false },
    }),
}));
vi.mock('#/hooks/useGeoblock.js', () => ({ useIsPerpsBlocked: () => ({ isBlocked: false, isLoading: false }) }));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({
    withSkipPinCodeCheck: (callback: () => Promise<unknown>) => callback(),
}));
vi.mock('#/helpers/closeFireflyWallet.js', () => ({ closeFireflyWallet: vi.fn().mockResolvedValue(false) }));
vi.mock('#/helpers/perpsFavoriteSync.js', () => ({ subscribeToPerpsFavoriteChanges: vi.fn() }));
vi.mock('#/helpers/perpsMutation.js', () => ({
    publishPerpsFavoriteChanged: vi.fn(),
    publishPerpsMutation: vi.fn().mockResolvedValue(undefined),
    publishPerpsMutationStarted: vi.fn().mockResolvedValue({ requestId: 'order' }),
}));
vi.mock('#/helpers/perpsTelemetry.js', () => ({
    capturePerpsWalletEvent: vi.fn(),
    capturePerpsWalletEventAndWait: vi.fn().mockResolvedValue(undefined),
    formatPerpsTelemetryToken: () => 'BTC-USDC-20x',
}));
vi.mock('#/helpers/swap/swapAnalytics.js', () => ({ WalletTelemetryEventId: {} }));
// No backend config in tests: the fee config query falls back to the client values.
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(() => ({ getPerpsConfig: vi.fn().mockRejectedValue(new Error('offline')) })),
}));

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function renderOrder(props: Partial<ComponentProps<typeof PerpsOrderIntentPage>> = {}) {
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <I18nProvider i18n={i18n}>
                    <PerpsOrderIntentPage coin="BTC-USDC" direction="buy" {...props} />
                </I18nProvider>
            </QueryClientProvider>,
        );
    });
}

function enterSize(value: string) {
    const input = container.querySelector<HTMLInputElement>('input[placeholder="Size"]')!;
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

function submitButton() {
    return container.querySelector<HTMLButtonElement>('footer button')!;
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    i18n.loadAndActivate({ locale: 'en', messages: {} });
    // These cases cover the Advanced ticket; a new account would otherwise get the Simple one.
    window.localStorage.setItem('firefly-perps-ticket-mode', 'advanced');
    mocks.assetCtx.midPx = '100';
    mocks.assetCtx.markPx = '110';
    mocks.accountMode.pendingBuilderFee = undefined;
    mocks.order.mockResolvedValue({
        status: 'ok',
        response: { type: 'order', data: { statuses: [{ filled: { oid: 1, totalSz: '1', avgPx: '100' } }] } },
    });
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
    queryClient.clear();
    vi.useRealTimers();
});

describe('Perpetuals market order submission', () => {
    it.each([
        { direction: 'buy' as const, price: '108' },
        { direction: 'sell' as const, price: '92' },
    ])(
        'uses the mid price for $direction size and slippage without a recent stream tick',
        async ({ direction, price }) => {
            await renderOrder({ direction });
            enterSize('100');
            await act(async () => vi.advanceTimersByTimeAsync(15_000));
            expect(submitButton().disabled).toBe(false);

            await act(async () => submitButton().click());

            expect(mocks.order).toHaveBeenCalledWith({
                orders: [
                    {
                        a: 0,
                        b: direction === 'buy',
                        p: price,
                        s: '1',
                        r: false,
                        t: { limit: { tif: 'FrontendMarket' } },
                    },
                ],
                grouping: 'na',
                builder: { b: PERPS_FEE_CONFIG_FALLBACK.builderAddress, f: PERPS_FEE_CONFIG_FALLBACK.builderFee },
            });
            expect(mocks.error).not.toHaveBeenCalled();
        },
    );

    it('falls back to the mark price when no mid price is available', async () => {
        mocks.assetCtx.midPx = null;
        await renderOrder();
        enterSize('110');
        await act(async () => submitButton().click());

        expect(mocks.order.mock.lastCall?.[0].orders[0]).toMatchObject({ p: '118.8', s: '1' });
    });

    it('keeps the entered limit price and GTC order type', async () => {
        await renderOrder({ orderType: 'limit', initialLimitPrice: '80' });
        enterSize('80');
        await act(async () => submitButton().click());

        expect(mocks.order.mock.lastCall?.[0].orders[0]).toMatchObject({
            p: '80',
            s: '1',
            t: { limit: { tif: 'Gtc' } },
        });
    });

    it.each([undefined, '0', '-1', 'NaN', 'Infinity'])(
        'does not submit with an invalid reference price: %s',
        async (price) => {
            mocks.assetCtx.midPx = null;
            mocks.assetCtx.markPx = price;
            await renderOrder();
            enterSize('100');
            expect(submitButton().disabled).toBe(true);
            await act(async () => submitButton().click());
            expect(mocks.order).not.toHaveBeenCalled();
        },
    );
});

describe('Perpetuals first order', () => {
    it('approves the service fee before sending the order', async () => {
        const calls: string[] = [];
        mocks.accountMode.pendingBuilderFee = {
            feeRate: '0.05%',
            approve: vi.fn(async () => void calls.push('approve')),
        };
        mocks.order.mockImplementation(async () => {
            calls.push('order');
            return {
                status: 'ok',
                response: { type: 'order', data: { statuses: [{ filled: { oid: 1, totalSz: '1', avgPx: '100' } }] } },
            };
        });
        await renderOrder();
        expect(container.textContent).toContain('A 0.05% service fee charged by Firefly');
        enterSize('100');
        await act(async () => submitButton().click());

        expect(calls).toEqual(['approve', 'order']);
    });

    it('does not send the order when the approval fails', async () => {
        mocks.accountMode.pendingBuilderFee = {
            feeRate: '0.05%',
            approve: vi.fn().mockRejectedValue(new Error('User rejected')),
        };
        await renderOrder();
        enterSize('100');
        await act(async () => submitButton().click());

        expect(mocks.order).not.toHaveBeenCalled();
    });

    it('says nothing about the fee once it is approved', async () => {
        await renderOrder();
        expect(container.textContent).not.toContain('service fee');
    });
});

describe('Perpetuals order form hints', () => {
    it('warns about an order under the minimum value without blocking it', async () => {
        await renderOrder();
        enterSize('5');
        expect(container.textContent).toContain('Minimum order value is 10 USDC.');
        expect(submitButton().disabled).toBe(false);

        enterSize('100');
        expect(container.textContent).not.toContain('Minimum order value');
    });

    it('offers Reduce Only only with a position in the market', async () => {
        await renderOrder();
        expect(container.textContent).not.toContain('Reduce Only');
        expect(container.textContent).toContain('Take Profit / Stop Loss');
    });
});

describe('Perpetuals order form and the page market', () => {
    function pageMarket(coin: string, favorite?: boolean) {
        act(() => publishPerpsPageMarket({ type: 'PERPS_PAGE_MARKET_CHANGED', coin, favorite }));
    }

    it('follows the page to another market, keeping the side and order type', async () => {
        await renderOrder({ direction: 'sell', orderType: 'limit', openId: 'open-1' });
        pageMarket('ETH-USDC', true);

        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/perps',
            search: {
                kind: 'place-order',
                coin: 'ETH-USDC',
                direction: 'sell',
                orderType: 'limit',
                requestId: expect.any(String),
                openId: 'open-1',
                favorite: 'true',
            },
            replace: true,
        });
    });

    it('stays put when the page shows the market it is already on', async () => {
        await renderOrder();
        pageMarket('BTC-USDC');
        pageMarket('BTC');

        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('does not move while an order is being submitted', async () => {
        let finishOrder: (value: unknown) => void = () => {};
        mocks.order.mockImplementation(() => new Promise((resolve) => (finishOrder = resolve)));
        await renderOrder();
        enterSize('100');
        await act(async () => submitButton().click());

        // The mutation state reaches the form through a timer; the suite runs on fake ones.
        await act(async () => vi.advanceTimersByTimeAsync(0));
        expect(submitButton().textContent).toBe('Submitting…');

        pageMarket('ETH-USDC');
        expect(mocks.navigate).not.toHaveBeenCalled();

        await act(async () =>
            finishOrder({
                status: 'ok',
                response: { type: 'order', data: { statuses: [{ filled: { oid: 1, totalSz: '1', avgPx: '100' } }] } },
            }),
        );
    });

    it('stops listening once it is closed', async () => {
        await renderOrder();
        act(() => root.unmount());
        pageMarket('ETH-USDC');

        expect(mocks.navigate).not.toHaveBeenCalled();
        // afterEach unmounts again; give it a root to unmount.
        root = createRoot(container);
    });
});
