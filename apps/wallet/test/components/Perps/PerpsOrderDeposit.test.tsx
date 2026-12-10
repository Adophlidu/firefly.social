/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsOrderIntentPage } from '#/components/Perps/PerpsOrderIntentPage.js';
import { markPerpsOrderDraftDeposited, savePerpsOrderDraft } from '#/helpers/perpsOrderDraft.js';

const mocks = vi.hoisted(() => ({
    available: { value: ['0.0', '0.0'] as [string, string] },
    client: { createExchangeClient: () => ({ order: vi.fn() }) },
    navigate: vi.fn(),
    totalBalance: '100' as string | undefined,
}));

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
vi.mock('#/components/Perps/PerpsPoweredBy.js', () => ({ PerpsPoweredBy: () => null }));
vi.mock('#/components/Perps/usePerpsAccountValueStream.js', () => ({ usePerpsAccountValueStream: vi.fn() }));
vi.mock('#/components/Perps/useUnifiedCrossMargin.js', () => ({ useUnifiedCrossMargin: () => null }));
vi.mock('#/components/Perps/usePerpsMarketData.js', () => ({
    usePerpsMarketData: () => ({
        activeAssetData: { availableToTrade: mocks.available.value, leverage: { type: 'cross', value: 20 } },
        coinInfo: {
            name: 'BTC',
            index: 0,
            szDecimals: 3,
            maxLeverage: 20,
            assetCtx: { midPx: '100', markPx: '100' },
        },
        dex: '',
        rawCoin: 'BTC',
    }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useCachedEvmAddress: () => '0x0000000000000000000000000000000000000001',
}));
vi.mock('#/hooks/useTotalBalance.js', () => ({
    useTotalBalance: () => ({ data: mocks.totalBalance }),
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
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: vi.fn(() => ({ getPerpsConfig: vi.fn().mockRejectedValue(new Error('offline')) })),
}));

const COIN = 'BTC-USDC';

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function renderOrder(props: Partial<ComponentProps<typeof PerpsOrderIntentPage>> = {}) {
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <I18nProvider i18n={i18n}>
                    <PerpsOrderIntentPage key={props.openId} coin={COIN} direction="buy" openId="open-1" {...props} />
                </I18nProvider>
            </QueryClientProvider>,
        );
    });
}

function remount() {
    act(() => root.unmount());
    root = createRoot(container);
}

function sizeInput() {
    return container.querySelector<HTMLInputElement>('input[placeholder="Size"]')!;
}

function enterSize(value: string) {
    const input = sizeInput();
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

function submitButton() {
    return container.querySelector<HTMLButtonElement>('footer button')!;
}

function selectedSide() {
    return container.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
}

function clickText(text: string) {
    const button = [...container.querySelectorAll('button')].find((candidate) => candidate.textContent === text)!;
    act(() => button.click());
}

function saveDraft(overrides: Partial<Parameters<typeof savePerpsOrderDraft>[1]> = {}) {
    savePerpsOrderDraft(
        { coin: COIN, openId: 'open-1' },
        {
            direction: 'buy',
            sizeInput: '100',
            sizeUnit: 'USDC',
            sizePercentage: 0,
            orderType: 'market',
            limitPrice: '',
            reduceOnly: false,
            hasTpSl: false,
            takeProfitPrice: '',
            stopLossPrice: '',
            tpSlMethod: 'usd',
            ...overrides,
        },
        '0.0',
    );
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
    window.sessionStorage.clear();
    // These cases cover the Advanced ticket; a new account would otherwise get the Simple one.
    window.localStorage.setItem('firefly-perps-ticket-mode', 'advanced');
    i18n.loadAndActivate({ locale: 'en', messages: {} });
    mocks.available.value = ['0.0', '0.0'];
    mocks.totalBalance = '100';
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

describe('Perpetuals order form for an account short on funds', () => {
    it('offers the deposit with the amount still missing', async () => {
        await renderOrder();
        enterSize('100');

        expect(submitButton().textContent).toBe('Deposit to trade');
        expect(submitButton().disabled).toBe(false);
        // $100 at the 20x account default.
        expect(container.textContent).toContain('You need $5.00 more to place this order.');

        await act(async () => submitButton().click());

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/perps/deposit' });
    });

    it('routes straight to crypto QR deposit and keeps the draft when the Firefly wallet is empty', async () => {
        mocks.totalBalance = '0';
        await renderOrder();
        enterSize('100');

        await act(async () => submitButton().click());

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/deposit', search: { account: 'perps' } });

        remount();
        await renderOrder();

        expect(sizeInput().value).toBe('100');
    });

    it('leaves the size alone when the percentage slider has no balance to work from', async () => {
        await renderOrder();
        enterSize('100');

        const slider = container.querySelector<HTMLInputElement>('input[type="range"]')!;
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, '50');
            slider.dispatchEvent(new Event('input', { bubbles: true }));
        });

        expect(sizeInput().value).toBe('100');
    });

    it('restores the form, flipped side and TP/SL included, when the deposit is left', async () => {
        await renderOrder();
        enterSize('100');
        clickText('Sell / Short');
        await act(async () => submitButton().click());

        remount();
        await renderOrder();

        expect(sizeInput().value).toBe('100');
        expect(submitButton().textContent).toBe('Deposit to trade');
        expect(selectedSide()).toBe('Sell / Short');
    });

    it('keeps the side and TP/SL from the draft', async () => {
        saveDraft({ direction: 'sell', hasTpSl: true, takeProfitPrice: '90', stopLossPrice: '110' });

        await renderOrder();

        expect(selectedSide()).toBe('Sell / Short');
        const prices = [...container.querySelectorAll('input')].map((input) => input.value);
        expect(prices).toEqual(expect.arrayContaining(['90', '110']));
    });

    it('gives a new intent priority over the draft of an earlier opening', async () => {
        saveDraft({ orderType: 'market' });

        await renderOrder({ openId: 'open-2', orderType: 'limit', initialLimitPrice: '95', requestId: 'book-click' });

        expect(sizeInput().value).toBe('');
        expect([...container.querySelectorAll('input')].map((input) => input.value)).toContain('95');
    });

    it('does not offer another deposit while the one from this form is landing', async () => {
        saveDraft();
        markPerpsOrderDraftDeposited();

        await renderOrder();

        expect(submitButton().textContent).toBe('Waiting for funds…');
        expect(submitButton().disabled).toBe(true);
        expect(container.textContent).not.toContain('more to place this order');
    });

    it('offers the deposit again after the wait runs out', async () => {
        saveDraft();
        markPerpsOrderDraftDeposited();
        await renderOrder();

        await act(async () => vi.advanceTimersByTimeAsync(3 * 60 * 1000));

        expect(submitButton().textContent).toBe('Deposit to trade');
        expect(submitButton().disabled).toBe(false);
    });

    it('lets the order through once the deposit has landed', async () => {
        saveDraft();
        markPerpsOrderDraftDeposited();
        mocks.available.value = ['50.0', '50.0'];

        await renderOrder();

        expect(submitButton().textContent).not.toContain('Waiting for funds');
        expect(submitButton().textContent).not.toContain('Deposit to trade');
        expect(submitButton().disabled).toBe(false);
    });

    it('asks for the rest when the deposit landed but falls short', async () => {
        saveDraft();
        markPerpsOrderDraftDeposited();
        mocks.available.value = ['2.0', '2.0'];

        await renderOrder();

        expect(submitButton().textContent).toBe('Deposit to trade');
        expect(container.textContent).toContain('You need $3.00 more to place this order.');
    });
});
