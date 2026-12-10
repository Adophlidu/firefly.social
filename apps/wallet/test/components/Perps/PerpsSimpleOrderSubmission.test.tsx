/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsOrderIntentPage } from '#/components/Perps/PerpsOrderIntentPage.js';
import { PERPS_FEE_CONFIG_FALLBACK } from '#/helpers/perpsFeeConfig.js';
import { savePerpsOrderDraft } from '#/helpers/perpsOrderDraft.js';

const mocks = vi.hoisted(() => {
    const order = vi.fn();
    const updateLeverage = vi.fn();
    return {
        order,
        updateLeverage,
        client: { createExchangeClient: () => ({ order, updateLeverage }) },
        positions: [] as unknown[],
        openOrders: [] as unknown[],
        accountState: 'success' as 'success' | 'loading' | 'error',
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
    perpsAccountQueryOptions: () =>
        mocks.accountState === 'success'
            ? {
                  queryKey: ['account'],
                  queryFn: async () => ({ assetPositions: mocks.positions }),
                  initialData: { assetPositions: mocks.positions },
                  staleTime: Infinity,
              }
            : {
                  queryKey: ['account'],
                  queryFn:
                      mocks.accountState === 'loading'
                          ? () => new Promise(() => {})
                          : async () => {
                                throw new Error('offline');
                            },
              },
    perpsOpenOrdersQueryOptions: () => ({
        queryKey: ['open-orders'],
        queryFn: async () => mocks.openOrders,
        initialData: mocks.openOrders,
        staleTime: Infinity,
    }),
}));
vi.mock('#/hooks/perps/usePerpsWalletClient.js', () => ({ usePerpsWalletClient: () => ({ data: {} }) }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('sonner', () => ({ toast: { error: mocks.error, success: vi.fn() } }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeAllSnackbars: vi.fn(),
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: mocks.error,
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));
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

function enterAmount(value: string) {
    const input = container.querySelector<HTMLInputElement>('input[placeholder="0.00"]')!;
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

function clickButton(text: string) {
    const button = [...container.querySelectorAll('button')].find((candidate) => candidate.textContent === text)!;
    act(() => button.click());
}

async function flushQueries() {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
    });
}

function hasButton(text: string) {
    return [...container.querySelectorAll('button')].some((candidate) => candidate.textContent === text);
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
    window.localStorage.clear();
    i18n.loadAndActivate({ locale: 'en', messages: {} });
    mocks.assetCtx.midPx = '100';
    mocks.assetCtx.markPx = '100';
    mocks.positions = [];
    mocks.openOrders = [];
    mocks.accountState = 'success';
    window.sessionStorage.clear();
    mocks.accountMode.pendingBuilderFee = undefined;
    mocks.updateLeverage.mockResolvedValue({ status: 'ok' });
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

describe('Perpetuals Simple ticket', () => {
    it('opens for a user without positions and stays on the mode the user picks', async () => {
        await renderOrder();
        expect(container.textContent).toContain('Amount you put in');
        expect(container.querySelector('input[placeholder="Size"]')).toBeNull();

        clickButton('Advanced');
        expect(container.querySelector('input[placeholder="Size"]')).not.toBeNull();
        expect(window.localStorage.getItem('firefly-perps-ticket-mode')).toBe('advanced');
    });

    it('opens the Advanced ticket for a user with an open position', async () => {
        mocks.positions = [
            { position: { coin: 'ETH', szi: '1', positionValue: '100', leverage: { type: 'cross', value: 5 } } },
        ];
        await renderOrder();
        expect(container.querySelector('input[placeholder="Size"]')).not.toBeNull();
    });

    it('sets 3x isolated, then places a market order of amount × leverage', async () => {
        await renderOrder();
        enterAmount('5');

        expect(container.textContent).toContain('3x · Isolated');
        expect(container.textContent).toContain('$15.00');
        expect(container.textContent).toMatch(/Closes automatically if BTC falls about [\d.]+% \(to \$[\d,.]+\)/);
        expect(submitButton().disabled).toBe(false);

        await act(async () => submitButton().click());

        expect(mocks.updateLeverage).toHaveBeenCalledWith({ asset: 0, isCross: false, leverage: 3 });
        expect(mocks.updateLeverage.mock.invocationCallOrder[0]).toBeLessThan(mocks.order.mock.invocationCallOrder[0]);
        expect(mocks.order.mock.lastCall?.[0]).toMatchObject({
            orders: [{ a: 0, b: true, s: '0.15', r: false, t: { limit: { tif: 'FrontendMarket' } } }],
            builder: { b: PERPS_FEE_CONFIG_FALLBACK.builderAddress, f: PERPS_FEE_CONFIG_FALLBACK.builderFee },
        });
        expect(mocks.error).not.toHaveBeenCalled();
    });

    it('uses the chosen leverage', async () => {
        await renderOrder();
        clickButton('5x');
        enterAmount('4');
        await act(async () => submitButton().click());

        expect(mocks.updateLeverage).toHaveBeenCalledWith({ asset: 0, isCross: false, leverage: 5 });
        expect(mocks.order.mock.lastCall?.[0].orders[0]).toMatchObject({ s: '0.2' });
    });

    it('keeps the leverage and margin mode of a position already open in the market', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        mocks.positions = [
            { position: { coin: 'BTC', szi: '0.1', positionValue: '10', leverage: { type: 'isolated', value: 10 } } },
        ];
        await renderOrder();
        enterAmount('2');

        expect(container.textContent).toContain('10x · Isolated');
        expect(container.textContent).not.toContain('2x3x5x10x');
        await act(async () => submitButton().click());

        expect(mocks.updateLeverage).not.toHaveBeenCalled();
        expect(mocks.order.mock.lastCall?.[0].orders[0]).toMatchObject({ s: '0.2' });
    });

    it('explains the minimum order value', async () => {
        await renderOrder();
        enterAmount('3');

        expect(container.textContent).toContain('Positions start at 10 USDC. At 3x, put in at least 3.34 USDC.');
    });

    it('does not place the order when setting the leverage fails', async () => {
        mocks.updateLeverage.mockRejectedValue(new Error('Leverage update rejected'));
        await renderOrder();
        enterAmount('5');
        await act(async () => submitButton().click());

        expect(mocks.order).not.toHaveBeenCalled();
        expect(mocks.error).toHaveBeenCalledWith('Order failed: Leverage update rejected');
    });

    it('waits for the account before choosing a ticket', async () => {
        mocks.accountState = 'loading';
        await renderOrder();

        expect(container.textContent).not.toContain('Amount you put in');
        expect(container.querySelector('input[placeholder="Size"]')).toBeNull();
        expect(submitButton().disabled).toBe(true);
    });

    it('does not change leverage while the account is still loading', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        mocks.accountState = 'loading';
        await renderOrder();
        enterAmount('5');

        expect(submitButton().disabled).toBe(true);
        await act(async () => submitButton().click());
        expect(mocks.updateLeverage).not.toHaveBeenCalled();
        expect(mocks.order).not.toHaveBeenCalled();
    });

    it('blocks the Simple order when the account failed to load', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        mocks.accountState = 'error';
        await renderOrder();
        await flushQueries();
        enterAmount('5');

        expect(container.textContent).toContain('Your BTC position could not be loaded');
        expect(submitButton().disabled).toBe(true);
        await act(async () => submitButton().click());
        expect(mocks.updateLeverage).not.toHaveBeenCalled();
    });

    it('opens Advanced when the account failed to load and no mode is stored', async () => {
        mocks.accountState = 'error';
        await renderOrder();
        await flushQueries();

        expect(container.querySelector('input[placeholder="Size"]')).not.toBeNull();
    });

    it('keeps the leverage of a market with a resting order', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        mocks.openOrders = [{ coin: 'BTC', oid: 7, side: 'B', limitPx: '90', sz: '0.1' }];
        await renderOrder();
        enterAmount('2');

        expect(container.textContent).toContain('10x · Isolated');
        expect(container.textContent).toContain('Your open BTC orders use this leverage and margin mode.');
        await act(async () => submitButton().click());

        expect(mocks.updateLeverage).not.toHaveBeenCalled();
        expect(mocks.order.mock.lastCall?.[0].orders[0]).toMatchObject({ s: '0.2' });
    });

    it('shows Advanced for a limit intent without changing the stored mode', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        await renderOrder({ orderType: 'limit', initialLimitPrice: '95', requestId: 'r1' });

        expect(container.querySelector('input[placeholder="Size"]')).not.toBeNull();
        expect(container.querySelector<HTMLInputElement>('input[placeholder="Price"]')?.value).toBe('95');
        expect(window.localStorage.getItem('firefly-perps-ticket-mode')).toBe('simple');

        await renderOrder({ orderType: 'market', requestId: 'r2' });
        expect(container.textContent).toContain('Amount you put in');

        await renderOrder({ orderType: 'limit', initialLimitPrice: '96', requestId: 'r3' });
        expect(container.querySelector('input[placeholder="Size"]')).not.toBeNull();
    });

    it('places one order on a double click', async () => {
        await renderOrder();
        enterAmount('5');
        await act(async () => {
            submitButton().click();
            submitButton().click();
        });

        expect(mocks.updateLeverage).toHaveBeenCalledTimes(1);
        expect(mocks.order).toHaveBeenCalledTimes(1);
    });

    it('says the leverage changed when the order fails after it', async () => {
        mocks.order.mockRejectedValue(new Error('Order 0: Price too far from oracle'));
        await renderOrder();
        enterAmount('5');
        await act(async () => submitButton().click());

        expect(mocks.updateLeverage).toHaveBeenCalled();
        expect(mocks.error).toHaveBeenCalledWith(
            expect.stringMatching(/^Leverage for BTC is now 3x isolated, but the order failed: /),
        );
    });

    it('ignores a stale take-profit price while TP/SL is off', async () => {
        window.localStorage.setItem('firefly-perps-ticket-mode', 'simple');
        savePerpsOrderDraft(
            { coin: 'BTC-USDC', openId: 'o1' },
            {
                direction: 'buy',
                sizeInput: '',
                sizeUnit: 'USDC',
                sizePercentage: 0,
                orderType: 'market',
                limitPrice: '',
                reduceOnly: false,
                hasTpSl: false,
                takeProfitPrice: '100.123456',
                stopLossPrice: '',
                tpSlMethod: 'usd',
            },
            '1000',
        );
        await renderOrder({ openId: 'o1' });
        enterAmount('5');
        await act(async () => submitButton().click());

        expect(mocks.error).not.toHaveBeenCalled();
        expect(mocks.order).toHaveBeenCalledTimes(1);
    });

    it('counts the fee to open against the balance, as Max does', async () => {
        await renderOrder();
        enterAmount('1000');
        expect(submitButton().textContent).toBe('Deposit to trade');

        clickButton('Max');
        expect(submitButton().textContent).toBe('Place Order');
        expect(submitButton().disabled).toBe(false);
    });

    it('leaves out quick amounts below the minimum order value at the chosen leverage', async () => {
        mocks.assetCtx.midPx = '70000';
        mocks.assetCtx.markPx = '70000';
        await renderOrder();
        clickButton('2x');

        expect(hasButton('$5')).toBe(false);
        expect(hasButton('$25')).toBe(false);
        expect(hasButton('$50')).toBe(true);
    });
});
