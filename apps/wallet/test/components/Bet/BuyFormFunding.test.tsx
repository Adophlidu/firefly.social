/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ReactNode, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Address } from 'viem';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { BuyLimitForm, BuyMarketForm } from '#/components/Bet/BuyForm.js';
import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { BetLimitExpirationRule } from '#/helpers/polymarketExpiration.js';

const PROXY = '0x00000000000000000000000000000000000000aa' as Address;
const WALLET = '0x00000000000000000000000000000000000000bb';

const mocks = vi.hoisted(() => ({
    balances: {} as Record<string, number>,
    getMultiChainTokenList: vi.fn(),
    getPolymarketToWinAmount: vi.fn(async () => ({ avg_price: 0.4, win_amount: 25 })),
}));

vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({ createWagmiPublicClient: vi.fn() }));
vi.mock('@dimensiondev/web3/utils/resolvePublicRpcUrl', () => ({ resolvePublicRpcUrl: vi.fn() }));
vi.mock('wagmi', () => ({
    useConfig: () => ({}),
    useConnection: () => ({ address: WALLET }),
    useConnections: () => [],
}));
vi.mock('wagmi/actions', () => ({
    simulateContract: vi.fn(),
    waitForTransactionReceipt: vi.fn(),
    writeContract: vi.fn(),
}));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({ switchEvmConnectorChain: vi.fn() }));
vi.mock('#/components/Bet/BetLimitExpirationField.js', () => ({ BetLimitExpirationField: () => null }));
vi.mock('#/components/Bet/QuickBuyConfirmDialog.js', () => ({ QuickBuyConfirmDialog: () => null }));
vi.mock('#/components/Geoblock/RestrictedRegionButton.js', () => ({
    RestrictedRegionButton: () => <button>Restricted</button>,
}));
vi.mock('#/helpers/formatTokenFromFireflyTokenAsset.js', () => ({
    formatTokenFromFireflyTokenAsset: (token: { id: string; amount: number }) => token,
}));
vi.mock('#/helpers/swap/swapAnalytics.js', () => ({
    captureWalletTelemetryEvent: vi.fn(),
    WalletTelemetryEventId: {},
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getMultiChainTokenList: mocks.getMultiChainTokenList,
        getPolymarketToWinAmount: mocks.getPolymarketToWinAmount,
    }),
}));

let root: Root;
let container: HTMLDivElement;
let onSubmit: ReturnType<typeof vi.fn>;
let onDeposit: ReturnType<typeof vi.fn>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function setBalances(predict: number, wallet: number) {
    mocks.balances = { [PROXY]: predict, [WALLET]: wallet };
}

async function render(node: ReactNode) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <I18nProvider i18n={i18n}>
                    <Suspense fallback={<div>loading</div>}>{node}</Suspense>
                </I18nProvider>
            </QueryClientProvider>,
        );
    });
    await vi.waitFor(() => expect(container.textContent).not.toContain('loading'));
}

function marketForm(props: Partial<Parameters<typeof BuyMarketForm>[0]> = {}) {
    return (
        <BuyMarketForm
            proxyAddress={PROXY}
            outcome="Yes"
            tokenId="1"
            onSubmit={onSubmit as never}
            onDeposit={onDeposit as never}
            {...props}
        />
    );
}

function limitForm(props: Partial<Parameters<typeof BuyLimitForm>[0]> = {}) {
    return (
        <BuyLimitForm
            proxyAddress={PROXY}
            outcome="Yes"
            tokenId="1"
            defaultLimitPrice={0.4}
            expiration={BetLimitExpirationRule.GTC}
            onExpirationChange={vi.fn()}
            onSubmit={onSubmit as never}
            onDeposit={onDeposit as never}
            {...props}
        />
    );
}

function setInput(input: HTMLInputElement, value: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}

async function enterAmount(value: string) {
    setInput(container.querySelector<HTMLInputElement>('input')!, value);
    await act(async () => {
        await Promise.resolve();
    });
}

async function enterShares(value: string) {
    // The limit price input comes first; shares is the last one on the form.
    setInput([...container.querySelectorAll<HTMLInputElement>('input')].at(-1)!, value);
    await act(async () => {
        await Promise.resolve();
    });
}

function button(label: string) {
    return [...container.querySelectorAll('button')].find((x) => x.textContent?.trim() === label);
}

describe('prediction buy forms and funding', () => {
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
        onSubmit = vi.fn();
        onDeposit = vi.fn();
        setBalances(0, 0);
        mocks.getMultiChainTokenList.mockReset();
        mocks.getMultiChainTokenList.mockImplementation(async ([address]: [string]) => ({
            tokenAssets: [{ id: P_USDC_POLYGON_ADDRESS, amount: mocks.balances[address] ?? 0 }],
        }));
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    describe('market order', () => {
        it('without an account: shows the form, then asks for a deposit at the order size', async () => {
            await render(marketForm({ proxyAddress: null }));

            expect(button('Buy Yes')?.disabled).toBe(true);
            expect(container.textContent).not.toContain('more to place this order');

            await enterAmount('10');
            expect(container.textContent).toContain('You need $10');
            expect(button('Deposit to trade')?.disabled).toBe(false);

            act(() => button('Deposit to trade')!.click());
            expect(onDeposit).toHaveBeenCalledExactlyOnceWith({ amount: '10' });
            expect(onSubmit).not.toHaveBeenCalled();
        });

        it('without an account: wallet USDC does not offer Quick Buy, which has nowhere to send it', async () => {
            setBalances(0, 50);
            await render(marketForm({ proxyAddress: null }));
            await enterAmount('10');

            expect(button('Quick Buy')).toBeUndefined();
            expect(button('Deposit to trade')).toBeDefined();
        });

        it('with an empty account: replaces the dead Insufficient Balance button', async () => {
            await render(marketForm());
            await enterAmount('10');

            expect(button('Insufficient Balance')).toBeUndefined();
            expect(container.textContent).toContain('You need $10');
            expect(button('Deposit to trade')?.disabled).toBe(false);
        });

        it('asks only for what the predict balance and wallet miss', async () => {
            setBalances(4, 3);
            await render(marketForm());
            await enterAmount('10');

            expect(container.textContent).toContain('You need $3');
        });

        it('keeps the normal buy when the predict balance covers the order', async () => {
            setBalances(100, 0);
            await render(marketForm());
            await enterAmount('10');

            expect(button('Deposit to trade')).toBeUndefined();
            expect(button('Buy Yes')?.disabled).toBe(false);
            act(() => button('Buy Yes')!.click());
            expect(onSubmit).toHaveBeenCalledWith('10');
            expect(onDeposit).not.toHaveBeenCalled();
        });

        it('keeps Quick Buy when the wallet covers the rest', async () => {
            setBalances(4, 50);
            await render(marketForm());
            await enterAmount('10');

            expect(button('Quick Buy')?.disabled).toBe(false);
            expect(button('Deposit to trade')).toBeUndefined();
        });

        it('keeps the $2 minimum ahead of any deposit', async () => {
            await render(marketForm({ proxyAddress: null }));
            await enterAmount('1');

            expect(button('Minimum $2 required')?.disabled).toBe(true);
            expect(button('Deposit to trade')).toBeUndefined();
        });

        it('never offers a deposit on a closed market', async () => {
            await render(marketForm({ submitDisabled: true }));
            await enterAmount('10');

            expect(button('Deposit to trade')).toBeUndefined();
            expect(button('Insufficient Balance')?.disabled).toBe(true);
        });

        it('offers no Quick Buy on a closed market without an account', async () => {
            setBalances(0, 50);
            await render(marketForm({ proxyAddress: null, submitDisabled: true }));
            await enterAmount('10');

            expect(button('Quick Buy')).toBeUndefined();
            expect(button('Buy Yes')?.disabled).toBe(true);
        });

        it('comes back filled after a deposit, and buys once the balance covers it', async () => {
            setBalances(100, 0);
            await render(marketForm({ defaultAmount: '10' }));

            expect(button('Buy Yes')?.disabled).toBe(false);
            act(() => button('Buy Yes')!.click());
            expect(onSubmit).toHaveBeenCalledWith('10');
        });

        it('comes back filled and still short when the deposit has not landed', async () => {
            await render(marketForm({ defaultAmount: '10' }));

            expect(button('Deposit to trade')).toBeDefined();
            expect(container.textContent).toContain('You need $10');
        });

        it('keeps the restricted region button above everything', async () => {
            await render(marketForm({ geoRestricted: true, proxyAddress: null }));
            await enterAmount('10');

            expect(button('Restricted')).toBeDefined();
            expect(button('Deposit to trade')).toBeUndefined();
        });
    });

    describe('balance refresh while a deposit lands', () => {
        beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
        afterEach(() => vi.useRealTimers());

        async function balanceRequestsAfterWaiting() {
            mocks.getMultiChainTokenList.mockClear();
            await act(async () => {
                await vi.advanceTimersByTimeAsync(10_500);
            });
            return mocks.getMultiChainTokenList.mock.calls.filter(([addresses]) => addresses[0] === PROXY).length;
        }

        it('polls the predict balance and turns into Buy when the funds arrive', async () => {
            await render(marketForm({ defaultAmount: '10', fundingPending: true }));
            expect(button('Deposit to trade')).toBeDefined();

            setBalances(100, 0);
            expect(await balanceRequestsAfterWaiting()).toBe(1);
            await vi.waitFor(() => expect(button('Buy Yes')?.disabled).toBe(false));
        });

        it('does not poll on a normal visit', async () => {
            setBalances(100, 0);
            await render(marketForm());

            expect(await balanceRequestsAfterWaiting()).toBe(0);
        });
    });

    describe('limit order', () => {
        it('without an account: asks for a deposit at shares times price', async () => {
            await render(limitForm({ proxyAddress: null }));
            await enterShares('10');

            expect(container.textContent).toContain('You need $4');
            act(() => button('Deposit to trade')!.click());
            expect(onDeposit).toHaveBeenCalledExactlyOnceWith({ shares: '10', limitPrice: '0.4' });
        });

        it('keeps the normal buy when the predict balance covers the order', async () => {
            setBalances(100, 0);
            await render(limitForm());
            await enterShares('10');

            expect(button('Buy Yes')?.disabled).toBe(false);
            act(() => button('Buy Yes')!.click());
            expect(onSubmit).toHaveBeenCalledWith({ shares: 10, limitPrice: 0.4 });
        });

        it('keeps Quick Buy when the wallet covers the rest', async () => {
            setBalances(1, 50);
            await render(limitForm());
            await enterShares('10');

            expect(button('Quick Buy')?.disabled).toBe(false);
        });

        it('never offers a deposit on a closed market', async () => {
            await render(limitForm({ submitDisabled: true }));
            await enterShares('10');

            expect(button('Deposit to trade')).toBeUndefined();
        });

        it('comes back filled after a deposit, at the price the user chose', async () => {
            setBalances(100, 0);
            await render(limitForm({ defaultShares: '10', defaultLimitPrice: '0.27' }));

            act(() => button('Buy Yes')!.click());
            expect(onSubmit).toHaveBeenCalledWith({ shares: 10, limitPrice: 0.27 });
        });

        it('stays disabled until the order is complete', async () => {
            await render(limitForm({ proxyAddress: null }));

            expect(button('Buy Yes')?.disabled).toBe(true);
            expect(button('Deposit to trade')).toBeUndefined();
        });
    });
});
