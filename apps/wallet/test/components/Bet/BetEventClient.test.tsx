/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, Component, type ReactNode, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import BetEventClient from '#/components/Bet/BetEventClient.js';
import { InvalidPolymarketAccountError } from '#/constants/error.js';

const PROXY = '0x00000000000000000000000000000000000000aa';

const mocks = vi.hoisted(() => ({
    getPolymarketAccount: vi.fn(),
    createPolymarketMarketOrder: vi.fn(),
    forms: [] as Array<Record<string, unknown> & { name: string; proxyAddress: string | null }>,
    openBetDeposit: vi.fn(),
    clearBetDepositReturn: vi.fn(),
    search: {} as Record<string, unknown>,
    navigate: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    closeSnackbar: vi.fn(),
    closeAllSnackbars: vi.fn(),
}));

function stubForm(name: string) {
    return (props: { proxyAddress: string | null }) => {
        mocks.forms.push({ name, ...props });
        return <div data-testid="form">{name}</div>;
    };
}

vi.mock('#/components/Bet/BuyForm.js', () => ({
    BuyMarketForm: stubForm('buy-market'),
    BuyLimitForm: stubForm('buy-limit'),
}));
vi.mock('#/components/Bet/SellForm.js', () => ({
    SellMarketForm: stubForm('sell-market'),
    SellLimitForm: stubForm('sell-limit'),
}));
vi.mock('#/components/Bet/BetEventLoading.js', () => ({
    BetEventLoading: () => <div data-testid="loading" />,
}));
vi.mock('#/components/Image.js', () => ({ Image: () => null }));
vi.mock('@dimensiondev/assets/random-firefly.svg', () => ({ default: () => null }));
vi.mock('@tanstack/react-router', () => ({
    useNavigate: () => mocks.navigate,
    useLocation: () => ({ pathname: '/bet/event/market', search: mocks.search }),
}));
vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: {},
    iframeBridgeProvider: { request: vi.fn() },
}));
vi.mock('@dimensiondev/polymarket/MarketsWebSocketProvider', () => ({
    MarketsWebSocketProvider: class {
        subscribeToMarket = vi.fn();
        close = vi.fn();
    },
}));
vi.mock('#/hooks/bet/useOpenBetDeposit.js', () => ({ useOpenBetDeposit: () => mocks.openBetDeposit }));
vi.mock('#/helpers/betDepositReturn.js', () => ({ clearBetDepositReturn: mocks.clearBetDepositReturn }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeAllSnackbars: mocks.closeAllSnackbars,
    closeSnackbar: mocks.closeSnackbar,
    enqueueErrorMessage: mocks.enqueueErrorMessage,
    enqueueLoadingMessage: mocks.enqueueLoadingMessage,
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
}));
vi.mock('#/hooks/useGeoblock.js', () => ({ useIsBetsBlocked: () => ({ isBlocked: false, isLoading: false }) }));
vi.mock('#/helpers/swap/swapAnalytics.js', () => ({
    captureWalletTelemetryEvent: vi.fn(),
    WalletTelemetryEventId: {},
}));
vi.mock('#/providers/polymarket/gamma.js', () => ({
    polymarketGammaEndpoint: {
        getMarketBySlug: vi.fn(async () => ({
            ok: true,
            status: 200,
            data: {
                slug: 'market',
                question: 'Will it happen?',
                conditionId: '0xcondition',
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.4","0.6"]',
                clobTokenIds: '["1","2"]',
            },
        })),
    },
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getPolymarketAccount: mocks.getPolymarketAccount,
        getPolymarketEventBySlug: vi.fn(async () => null),
        getPolymarketOrderBooks: vi.fn(async () => []),
        getPolymarketPositions: vi.fn(async () => ({ positions: [], nextCursor: null })),
        createPolymarketMarketOrder: mocks.createPolymarketMarketOrder,
    }),
}));

class Boundary extends Component<{ children: ReactNode }, { error?: Error }> {
    override state: { error?: Error } = {};
    static getDerivedStateFromError(error: Error) {
        return { error };
    }
    override render() {
        return this.state.error ? <div data-testid="error">{this.state.error.name}</div> : this.props.children;
    }
}

let root: Root;
let container: HTMLDivElement;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let queryClient: QueryClient;

async function render() {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <I18nProvider i18n={i18n}>
                    <Boundary>
                        <Suspense fallback={<div data-testid="suspense" />}>
                            <BetEventClient id="market" />
                        </Suspense>
                    </Boundary>
                </I18nProvider>
            </QueryClientProvider>,
        );
    });
    await vi.waitFor(() => expect(container.querySelector('[data-testid="loading"]')).toBeNull());
    await act(async () => {
        await Promise.resolve();
    });
}

// Query observers notify on a later macrotask, so a state change reaches React only after this.
async function flushQueryNotifications() {
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve));
    });
}

describe('BetEventClient predict account', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.loadAndActivate({ locale: 'en', messages: {} });
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    });

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        mocks.forms.length = 0;
        mocks.search = {};
        mocks.navigate.mockClear();
        mocks.createPolymarketMarketOrder.mockReset();
        mocks.openBetDeposit.mockClear();
        mocks.clearBetDepositReturn.mockClear();
        mocks.enqueueLoadingMessage.mockClear();
        mocks.enqueueSuccessMessage.mockClear();
        mocks.enqueueErrorMessage.mockClear();
        mocks.closeSnackbar.mockClear();
        mocks.closeAllSnackbars.mockClear();
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.restoreAllMocks();
    });

    it('shows the order form without a predict account', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();

        await vi.waitFor(() => expect(container.querySelector('[data-testid="form"]')?.textContent).toBe('buy-market'));
        expect(mocks.forms.at(-1)?.proxyAddress).toBeNull();
    });

    it('keeps the form mounted while a refetch confirms there is no account', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(container.querySelector('[data-testid="form"]')).not.toBeNull());
        const form = container.querySelector('[data-testid="form"]');

        let settle = (_error: Error) => {};
        mocks.getPolymarketAccount.mockImplementationOnce(() => new Promise((_, reject) => (settle = reject)));
        // What FIREFLY_WALLET_REFRESH does when the host re-expands the wallet.
        let refresh = Promise.resolve();
        await act(async () => {
            refresh = queryClient.invalidateQueries();
        });
        await flushQueryNotifications();

        expect(queryClient.getQueryState(['getPolymarketAccount'])?.status).toBe('pending');
        expect(container.querySelector('[data-testid="loading"]')).toBeNull();
        expect(container.querySelector('[data-testid="form"]')).toBe(form);

        await act(async () => {
            settle(new InvalidPolymarketAccountError());
            await refresh;
        });
        expect(container.querySelector('[data-testid="form"]')).toBe(form);
        expect(mocks.forms.at(-1)?.proxyAddress).toBeNull();
    });

    it('hands the form the account a refetch finds', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(mocks.forms.length).toBeGreaterThan(0));

        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        await act(async () => {
            await queryClient.invalidateQueries();
        });

        await vi.waitFor(() => expect(mocks.forms.at(-1)?.proxyAddress).toBe(PROXY));
    });

    it('waits again when the account query is reset', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(container.querySelector('[data-testid="form"]')).not.toBeNull());

        mocks.getPolymarketAccount.mockImplementationOnce(() => new Promise(() => {}));
        await act(async () => {
            void queryClient.resetQueries();
        });
        await flushQueryNotifications();

        expect(container.querySelector('[data-testid="loading"]')).not.toBeNull();
        expect(container.querySelector('[data-testid="form"]')).toBeNull();
    });

    it('passes the proxy address of an existing account to the form', async () => {
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        await render();

        await vi.waitFor(() => expect(container.querySelector('[data-testid="form"]')).not.toBeNull());
        expect(mocks.forms.at(-1)?.proxyAddress).toBe(PROXY);
    });

    it('still fails the page when the account cannot be loaded', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new TypeError('Failed to fetch'));
        await render();

        await vi.waitFor(() => expect(container.querySelector('[data-testid="error"]')?.textContent).toBe('TypeError'));
        expect(mocks.forms).toHaveLength(0);
    });

    it('hands the deposit the event URL with what the form held', async () => {
        mocks.search = { outcome: 1, eventSlug: 'event', modal: 'deposit-via-crypto' };
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(mocks.forms.length).toBeGreaterThan(0));

        (mocks.forms.at(-1)!.onDeposit as (draft: { amount: string }) => void)({ amount: '10' });

        expect(mocks.openBetDeposit).toHaveBeenCalledExactlyOnceWith({
            pathname: '/bet/event/market',
            search: {
                outcome: '1',
                eventSlug: 'event',
                side: 'buy',
                type: 'market',
                expiration: 'gtc',
                funding: '1',
                amount: '10',
            },
        });
    });

    it('fills the form back from the URL, numeric or not, and keeps the balance refreshing', async () => {
        mocks.search = { amount: 10.5, funding: '1' };
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        await render();

        await vi.waitFor(() => expect(mocks.forms.at(-1)?.defaultAmount).toBe('10.5'));
        expect(mocks.forms.at(-1)?.fundingPending).toBe(true);
    });

    it('starts empty on a new intent from the host', async () => {
        mocks.search = { outcome: '0', source: 'firefly' };
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        await render();

        await vi.waitFor(() => expect(mocks.forms.length).toBeGreaterThan(0));
        expect(mocks.forms.at(-1)?.defaultAmount).toBeUndefined();
        expect(mocks.forms.at(-1)?.fundingPending).toBe(false);
    });

    it('forgets the pending return once the form is back, not when it leaves', async () => {
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        await render();
        await vi.waitFor(() => expect(mocks.clearBetDepositReturn).toHaveBeenCalledOnce());

        act(() => root.unmount());
        expect(mocks.clearBetDepositReturn).toHaveBeenCalledOnce();
        root = createRoot(container);
    });

    it('opens the sell form without an account when the URL asks for it', async () => {
        mocks.search = { side: 'sell' };
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();

        await vi.waitFor(() =>
            expect(container.querySelector('[data-testid="form"]')?.textContent).toBe('sell-market'),
        );
        expect(mocks.forms.at(-1)?.proxyAddress).toBeNull();
    });

    it('succeeds immediately after createPolymarketMarketOrder returns transactionsHashes on buy', async () => {
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        mocks.createPolymarketMarketOrder.mockResolvedValue({
            orderId: 'order-1',
            makingAmount: '28.54',
            takingAmount: '11',
            status: 'matched',
            transactionsHashes: ['0x226095688fc0abbf4610090bdaee7b14357d1111111111111111111111111111'],
        });
        await render();
        await vi.waitFor(() => expect(mocks.forms.at(-1)?.name).toBe('buy-market'));

        const onSubmit = mocks.forms.at(-1)!.onSubmit as (amount: string) => Promise<unknown>;
        await act(async () => {
            await onSubmit('11');
        });

        expect(mocks.createPolymarketMarketOrder).toHaveBeenCalledExactlyOnceWith({
            tokenId: '1',
            side: 'BUY',
            amount: 11,
        });
        expect(mocks.enqueueLoadingMessage).toHaveBeenCalledOnce();
        expect(mocks.closeSnackbar).toHaveBeenCalledWith('place-order');
        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledOnce();
        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/bet', replace: true });
    });

    it('succeeds immediately after createPolymarketMarketOrder returns transactionsHashes on sell', async () => {
        mocks.search = { side: 'sell' };
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        mocks.createPolymarketMarketOrder.mockResolvedValue({
            orderId: 'order-2',
            makingAmount: '10',
            takingAmount: '3.7',
            status: 'matched',
            transactionsHashes: ['0x226095688fc0abbf4610090bdaee7b14357d2222222222222222222222222222'],
        });
        await render();
        await vi.waitFor(() => expect(mocks.forms.at(-1)?.name).toBe('sell-market'));

        const onSubmit = mocks.forms.at(-1)!.onSubmit as (args: {
            shares: number;
            fullSell: boolean;
        }) => Promise<unknown>;
        await act(async () => {
            await onSubmit({ shares: 10, fullSell: false });
        });

        expect(mocks.createPolymarketMarketOrder).toHaveBeenCalledExactlyOnceWith({
            tokenId: '1',
            side: 'SELL',
            amount: 10,
        });
        expect(mocks.closeSnackbar).toHaveBeenCalledWith('place-order');
        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledOnce();
        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/bet', replace: true });
    });

    it('enqueues an error toast without navigating when createPolymarketMarketOrder rejects', async () => {
        mocks.getPolymarketAccount.mockResolvedValue({ proxyAddress: PROXY });
        mocks.createPolymarketMarketOrder.mockRejectedValue(new Error('no match'));
        await render();
        await vi.waitFor(() => expect(mocks.forms.at(-1)?.name).toBe('buy-market'));

        const onSubmit = mocks.forms.at(-1)!.onSubmit as (amount: string) => Promise<unknown>;
        await act(async () => {
            await expect(onSubmit('11')).rejects.toThrow('no match');
        });

        expect(mocks.closeSnackbar).toHaveBeenCalledWith('place-order');
        expect(mocks.enqueueErrorMessage).toHaveBeenCalledOnce();
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});
