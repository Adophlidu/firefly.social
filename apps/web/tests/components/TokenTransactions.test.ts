/// @vitest-environment jsdom

// React #419 ("the server could not finish this Suspense boundary") on /token/:symbol fires
// from this tab: SwapTimeline drives a useSuspenseInfiniteQuery (networkMode: 'always') with no
// SSR prefetch in the token layout, so during SSR its queryFn runs server-side and a rejecting
// endpoint crashes the <Suspense> boundary — the client then observes #419. The fix wraps the
// <Suspense> in <NoSSR> (foxact noSSR() bails out on the server), so the swap-timeline query
// never runs during SSR. This test guards that routing: every <SwapTimeline> branch renders
// *through* <NoSSR> (client-only). The generic server-side mechanism is covered by
// SSRSuspenseRejection.test.ts; here we assert the component-level wiring.

import { cleanup, render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTestIdComponent } from '@tests/fixtures/components.js';
import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { Transactions } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/categories/Transactions.js';

// Per-test knobs. tx drives the active subcategory (mirrors the `?tx=` search param).
const { searchParamsMock, perpsCoinMock, isLoginMock, myWalletsMock } = vi.hoisted(() => ({
    isLoginMock: vi.fn<() => boolean>(),
    myWalletsMock: vi.fn(),
    searchParamsMock: vi.fn(),
    perpsCoinMock: vi.fn<() => string | undefined>(),
}));

// SwapTimeline is the rejecting suspense boundary under test. Stub it to a marker that surfaces
// which branch rendered (isFollowing vs an address), so we can assert routing without booting
// react-query.
vi.mock('#/components/Swap/SwapTimeline.js', () => ({
    SwapTimeline: ({ isFollowing, address }: { isFollowing?: boolean; address?: string | string[] }) =>
        createElement('div', {
            'data-testid': 'swap-timeline',
            'data-is-following': isFollowing ? 'true' : 'false',
            'data-address': [address ?? ''].flat().join(),
        }),
}));

// A token with its own Hyperliquid market swaps SwapTimeline for the mixed swaps + perps list.
vi.mock('#/components/TokenProfile/useTokenPerpsCoin.js', () => ({ useTokenPerpsCoin: () => perpsCoinMock() }));
vi.mock('#/components/Transactions/TokenTransactions.js', () => ({
    TokenTransactions: (props: {
        following: boolean;
        coin: string;
        swapAddresses?: string[];
        perpsAddresses?: string[];
    }) =>
        createElement('div', {
            'data-testid': 'token-transactions',
            'data-following': String(props.following),
            'data-coin': props.coin,
            'data-swap-address': props.swapAddresses?.join() ?? '',
            'data-perps-address': props.perpsAddresses?.join() ?? '',
        }),
}));
vi.mock('#/components/Transactions/TradesTypeFilter.js', () => ({
    TradesTypeFilter: createTestIdComponent('trades-type-filter'),
}));

// foxact's noSSR() only bails when `window` is undefined, so in jsdom the wrapped and unwrapped
// paths would render identically. Wrap children in a marker so we can assert the SwapTimeline
// branches routed through NoSSR (client-only) — i.e. the server never executes them.
vi.mock('#/components/NoSSR.js', () => ({ NoSSR: createTestIdComponent('no-ssr') }));

vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: createTestIdComponent('not-login-fallback') }));

vi.mock('@dimensiondev/ui/Avatar', () => ({
    Avatar: () => createElement('div', { 'data-testid': 'avatar' }),
}));

vi.mock('#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/loading.js', () => ({
    default: () => createElement('div', { 'data-testid': 'token-loading' }),
}));

vi.mock('#/esm/Link.js', () => ({
    Link: ({ children }: { children?: ReactNode }) => createElement('a', null, children),
}));

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('next/navigation.js', () => ({
    usePathname: () => '/token/cex/gho',
    useSearchParams: () => searchParamsMock(),
}));

// My Trades reads the wallets bound to the signed-in account, not the connected one.
vi.mock('#/components/TokenProfile/useMyTradeWallets.js', () => ({
    useMyTradeWallets: () => myWalletsMock(),
}));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => isLoginMock() }));
vi.mock('@dimensiondev/ui/NoResultsFallback', () => ({
    NoResultsFallback: createTestIdComponent('no-results-fallback'),
}));

vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({
    getStampAvatarByProfileId: () => 'stamp-url',
}));
vi.mock('#/helpers/getWalletProfileAvatar.js', () => ({
    getWalletProfileAvatar: () => 'wallet-avatar-url',
}));
vi.mock('#/helpers/swapActivityToTradeRecord.js', () => ({
    swapActivityToTradeRecord: () => null,
}));

vi.mock('@lingui/core/macro', () => ({ t: (strings: TemplateStringsArray) => strings[0] }));
vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));

function setSearchParam(tx: string | null) {
    searchParamsMock.mockReturnValue(new URLSearchParams(tx ? `tx=${tx}` : ''));
}

function renderTransactions(props: { trader?: string; traderName?: string; chainId?: number; tokenAddress?: string }) {
    return render(
        createElement(Transactions, {
            chainId: props.chainId ?? 1,
            tokenAddress: props.tokenAddress ?? '0xgho',
            token: null,
            trader: props.trader,
            traderName: props.traderName,
        }),
    );
}

beforeEach(() => {
    isLoginMock.mockReturnValue(true);
    myWalletsMock.mockReturnValue({ evm: ['0xeth0000', '0xeth0001'], solana: ['0xsol0000'], isLoading: false });
    // The sub-filter Tabs use ResizeObserver; jsdom does not provide it.
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    } as unknown as typeof ResizeObserver;
});

afterEach(() => {
    cleanup();
    searchParamsMock.mockReset();
    perpsCoinMock.mockReset();
});

describe('Transactions — swap-timeline branches are client-only (React #419 fix)', () => {
    test('Following branch renders through NoSSR (server never runs the swap query)', () => {
        setSearchParam(null); // default tab → first subcategory = "following"

        renderTransactions({});

        expect(document.querySelector('[data-testid="no-ssr"]')).not.toBeNull();
        const timeline = document.querySelector('[data-testid="swap-timeline"]');
        expect(timeline).not.toBeNull();
        expect(timeline?.getAttribute('data-is-following')).toBe('true');
    });

    test('Mine branch renders through NoSSR', () => {
        setSearchParam('mine');

        renderTransactions({});

        expect(document.querySelector('[data-testid="no-ssr"]')).not.toBeNull();
        const timeline = document.querySelector('[data-testid="swap-timeline"]');
        expect(timeline).not.toBeNull();
        expect(timeline?.getAttribute('data-is-following')).toBe('false');
        expect(timeline?.getAttribute('data-address')).toBe('0xeth0000,0xeth0001');
    });

    test('Mine signed out asks to sign in instead of reading the connected wallet', () => {
        setSearchParam('mine');
        isLoginMock.mockReturnValue(false);
        myWalletsMock.mockReturnValue({ evm: [], solana: [], isLoading: false });

        renderTransactions({});

        expect(document.querySelector('[data-testid="not-login-fallback"]')).not.toBeNull();
        expect(document.querySelector('[data-testid="swap-timeline"]')).toBeNull();
    });

    test('Mine signed in without a bound wallet shows the empty state', () => {
        setSearchParam('mine');
        myWalletsMock.mockReturnValue({ evm: [], solana: [], isLoading: false });

        renderTransactions({});

        expect(document.querySelector('[data-testid="no-results-fallback"]')).not.toBeNull();
        expect(document.querySelector('[data-testid="not-login-fallback"]')).toBeNull();
        expect(document.querySelector('[data-testid="swap-timeline"]')).toBeNull();
    });

    test('Trader branch renders through NoSSR', () => {
        setSearchParam(null); // trader provided → first subcategory = "trader"

        renderTransactions({ trader: '0xtrader', traderName: 'Alice' });

        expect(document.querySelector('[data-testid="no-ssr"]')).not.toBeNull();
        const timeline = document.querySelector('[data-testid="swap-timeline"]');
        expect(timeline).not.toBeNull();
        expect(timeline?.getAttribute('data-is-following')).toBe('false');
        expect(timeline?.getAttribute('data-address')).toBe('0xtrader');
    });
});

describe('Transactions — a token with a Hyperliquid market lists perps trades too', () => {
    const TRADER = '0x1111111111111111111111111111111111111111';

    test('no market: the swap list stays and no type filter is offered', () => {
        setSearchParam(null);

        renderTransactions({});

        expect(document.querySelector('[data-testid="token-transactions"]')).toBeNull();
        expect(document.querySelector('[data-testid="trades-type-filter"]')).toBeNull();
    });

    test('Following renders the mixed list through NoSSR, with the type filter', () => {
        setSearchParam(null);
        perpsCoinMock.mockReturnValue('ETH');

        renderTransactions({});

        const list = document.querySelector('[data-testid="no-ssr"] [data-testid="token-transactions"]');
        expect(list?.getAttribute('data-following')).toBe('true');
        expect(list?.getAttribute('data-coin')).toBe('ETH');
        expect(document.querySelector('[data-testid="swap-timeline"]')).toBeNull();
        expect(document.querySelector('[data-testid="trades-type-filter"]')).not.toBeNull();
    });

    test('Mine on a Solana token reads swaps from the Solana wallets and perps from the EVM wallets', () => {
        setSearchParam('mine');
        perpsCoinMock.mockReturnValue('SOL');

        renderTransactions({ chainId: 101 });

        const list = document.querySelector('[data-testid="token-transactions"]');
        expect(list?.getAttribute('data-swap-address')).toBe('0xsol0000');
        expect(list?.getAttribute('data-perps-address')).toBe('0xeth0000,0xeth0001');
    });

    test('Trader passes an EVM trader to both sources and keeps a non-EVM one out of perps', () => {
        setSearchParam(null);
        perpsCoinMock.mockReturnValue('ETH');

        renderTransactions({ trader: TRADER });
        let list = document.querySelector('[data-testid="token-transactions"]');
        expect(list?.getAttribute('data-swap-address')).toBe(TRADER);
        expect(list?.getAttribute('data-perps-address')).toBe(TRADER);
        cleanup();

        renderTransactions({ trader: 'SoLTrader1111' });
        list = document.querySelector('[data-testid="token-transactions"]');
        expect(list?.getAttribute('data-swap-address')).toBe('SoLTrader1111');
        expect(list?.getAttribute('data-perps-address')).toBe('');
    });
});
