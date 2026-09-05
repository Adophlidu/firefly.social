// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { SwapDetail } from '#/components/Swap/SwapDetail.js';
import type { SwapActivity, SwapToken, SwapTradeType } from '#/providers/types/Firefly.js';

const { notFound, state, useQuery } = vi.hoisted(() => ({
    notFound: vi.fn(() => {
        throw new Error('notFound');
    }),
    state: { activity: null as SwapActivity | null },
    useQuery: vi.fn(),
}));

vi.mock('@dimensiondev/assets/arrow-swap-horizontal.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/bought.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/exchange.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/export.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/more-circle.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/sold.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/swap.svg', () => ({ default: () => null }));

vi.mock('@dimensiondev/enums', () => ({
    NetworkType: { Ethereum: 'ethereum', Solana: 'solana' },
    Source: { Wallet: 'Wallet' },
}));
vi.mock('@dimensiondev/ui/EnsName', () => ({
    EnsName: ({ ens }: { ens: string }) => createElement('span', null, ens),
}));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => createElement('span', null, 'Loading') }));
vi.mock('@dimensiondev/utils/classNames', () => ({
    classNames: (...values: unknown[]) => values.filter((value) => typeof value === 'string').join(' '),
}));
vi.mock('@dimensiondev/utils/formatPrice', () => ({
    formatPrice: (value: string) => value,
    renderShrankPrice: (value: string) => value,
}));
vi.mock('@dimensiondev/utils/formatTokenUSD', () => ({ formatTokenUSD: (value: string) => `$${value}` }));
vi.mock('@dimensiondev/web3/chains', () => ({
    chains: [{ id: 1, name: 'Ethereum' }],
    isSolanaChain: (chainId: number) => chainId === 101 || chainId === 501,
}));
vi.mock('@dimensiondev/web3/utils', () => ({ formatAddress: () => '0x1111...1111' }));
vi.mock('@lingui/react/macro', () => ({
    Select: ({ value, other, ...labels }: { value: string; other: string; [key: string]: string }) =>
        createElement('span', null, labels[`_${value}`] ?? other),
    Trans: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('next/navigation.js', () => ({
    notFound,
    useSearchParams: () => new URLSearchParams(),
}));

vi.mock('#/app/[locale]/(normal)/tx/[chain_id]/[hash]/components/TxLink.js', () => ({
    AddressLink: ({ address }: { address: string }) =>
        createElement('span', { 'data-testid': 'contract-address' }, address),
    TxLink: ({ children }: { children?: ReactNode }) => createElement('span', null, children),
}));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => createElement('span', { 'data-testid': 'avatar' }) }));
vi.mock('@dimensiondev/ui/ChainIcon', () => ({
    ChainIcon: ({ chainId }: { chainId?: number }) =>
        createElement('span', { 'data-testid': 'chain-icon', 'data-chain-id': String(chainId) }),
}));
vi.mock('#/components/Comeback.js', () => ({ Comeback: () => null }));
vi.mock('#/components/Image.js', () => ({ Image: () => null }));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children?: ReactNode; href: string }) => createElement('a', { href }, children),
}));
vi.mock('#/components/NoSSR.js', () => ({ NoSSR: ({ children }: { children?: ReactNode }) => children }));
vi.mock('#/components/Swap/SwapActions.js', () => ({
    SwapActions: ({ isIntent }: { isIntent?: boolean }) =>
        createElement('button', { 'data-is-intent': isIntent ? 'true' : 'false' }, 'Trade'),
}));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({ TokenIcon: () => null }));
vi.mock('#/components/WalletBaseMoreAction.js', () => ({ WalletBaseMoreAction: () => null }));
vi.mock('#/helpers/getEnsNameFromDisplayInfo.js', () => ({ getEnsNameFromDisplayInfo: () => null }));
vi.mock('#/helpers/getProfileUrl.js', () => ({ getProfileUrl: () => '/profile/trader' }));
vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({ getStampAvatarByProfileId: () => '' }));
vi.mock('#/helpers/resolveExplorerLink.js', () => ({ resolveExplorerLink: () => '/explorer/transaction' }));
vi.mock('@dimensiondev/web3/resolvers', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/web3/resolvers')>()),
    resolveTokenPageUrl: ({ identity }: { identity: string }) => `/token/${identity}`,
}));
vi.mock('#/providers/firefly/endpoint/getSwapActivityByHash.js', () => ({ getSwapActivityByHash: vi.fn() }));

function createToken(overrides: Partial<SwapToken> = {}): SwapToken {
    return {
        logo: '',
        symbol: 'TOKEN',
        amount_usd: '10',
        amount_num: '1',
        amount_str: '1',
        name: 'Token',
        decimal: 18,
        price: '10',
        history_price: '8',
        price_change_24h: '1.5',
        address: '0x0000000000000000000000000000000000000001',
        ...overrides,
    };
}

const payToken = createToken({
    symbol: 'PAY',
    amount_num: '2',
    amount_usd: '20',
    name: 'Pay Token',
    address: '0x0000000000000000000000000000000000000002',
});
const receiveToken = createToken({
    symbol: 'RECEIVE',
    amount_num: '3',
    amount_usd: '30',
    name: 'Receive Token',
    address: '0x0000000000000000000000000000000000000003',
});
const targetToken = createToken({
    symbol: 'TARGET',
    amount_num: '5',
    amount_usd: '50',
    name: 'Target Token',
    address: '0x0000000000000000000000000000000000000004',
});

function createActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xswap',
        router_address: '',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: '1700000000',
        block_number: '123',
        from_token: payToken,
        to_token: receiveToken,
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        followingSources: [],
        ...overrides,
    };
}

function renderDetail(activity: SwapActivity) {
    state.activity = activity;
    return render(createElement(SwapDetail, { chainId: 1, hash: activity.hash }));
}

function expectTwoAmountCards(container: HTMLElement) {
    expect(container.querySelectorAll('a[href^="/token/"]')).toHaveLength(2);
    expect(screen.getByText('Pay Token')).toBeTruthy();
    expect(screen.getByText('Receive Token')).toBeTruthy();
    expect(container.textContent).toContain('- 2');
    expect(container.textContent).toContain('+ 3');
}

beforeEach(() => {
    state.activity = null;
    notFound.mockClear();
    useQuery.mockReset();
    useQuery.mockImplementation(() => ({ data: state.activity, isLoading: false }));
});

afterEach(cleanup);

describe('SwapDetail', () => {
    test.each([
        ['buy', 'Bought'],
        ['sell', 'Sold'],
    ] satisfies Array<[SwapTradeType, string]>)(
        'renders a current %s header with both amount cards and Trade',
        (type, label) => {
            const { container } = renderDetail(createActivity({ type, target_token: targetToken }));

            expect(screen.getByText(label)).toBeTruthy();
            expect(screen.getByText('TARGET')).toBeTruthy();
            expect(screen.getByText('Uniswap')).toBeTruthy();
            expectTwoAmountCards(container);
            expect(screen.getByRole('button', { name: 'Trade' }).getAttribute('data-is-intent')).toBe('false');
        },
    );

    test.each([
        ['unknown type', { type: 'BUY' as SwapTradeType, target_token: targetToken }],
        ['missing target token', { type: 'buy' as const, target_token: null }],
    ])('falls back to a Swapped header and both amount cards for %s', (_case, overrides) => {
        const { container } = renderDetail(createActivity(overrides));

        expect(screen.getByText('Swapped')).toBeTruthy();
        expect(screen.queryByText('Bought')).toBeNull();
        expect(screen.queryByText('Sold')).toBeNull();
        expectTwoAmountCards(container);
        expect(screen.getByRole('button', { name: 'Trade' })).toBeTruthy();
    });

    test('never uses router_address as the platform title', () => {
        const routerAddress = '0x9999999999999999999999999999999999999999';
        renderDetail(
            createActivity({
                type: 'buy',
                target_token: targetToken,
                dex_name: '',
                router_address: routerAddress,
            }),
        );

        const header = screen.getByText('Bought').closest('div');
        expect(header).not.toBeNull();
        expect(header?.textContent).not.toContain(routerAddress);
        expect(header?.textContent).not.toContain('on');
        expect(screen.getByTestId('contract-address').textContent).toBe(routerAddress);
    });

    test.each(['', '   '])('skips a token card when its address is %j and its labels are blank', (address) => {
        const activity = createActivity({
            from_token: createToken({ address, symbol: '', name: '' }),
        });

        const { container } = renderDetail(activity);

        expect(container.querySelectorAll('a[href^="/token/"]')).toHaveLength(1);
        expect(container.querySelector('a[href="/token/RECEIVE"]')).not.toBeNull();
        expect(screen.getByText('Receive Token')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Trade' })).toBeTruthy();
    });

    test('keeps transaction metadata when neither token card has a usable identity', () => {
        const invalidToken = createToken({ address: '', symbol: '', name: '' });
        const activity = createActivity({
            from_token: invalidToken,
            to_token: invalidToken,
        });

        const { container } = renderDetail(activity);

        expect(container.querySelectorAll('a[href^="/token/"]')).toHaveLength(0);
        expect(screen.getByText('Success')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Trade' })).toBeTruthy();
    });

    test('uses the real token address for navigation when the symbol is address-like', () => {
        const actualAddress = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
        const addressLikeSymbol = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
        const activity = createActivity({
            from_token: createToken({ address: actualAddress, symbol: addressLikeSymbol }),
        });

        const { container } = renderDetail(activity);

        expect(container.querySelector(`a[href="/token/${actualAddress}"]`)).not.toBeNull();
        expect(container.querySelector(`a[href="/token/${addressLikeSymbol}"]`)).toBeNull();
    });

    // The backend reports Solana as 501 while `solana.id` is 101, and the network row used to
    // compare against 101 alone, falling through to the EVM branch for every Solana swap.
    test.each([101, 501])('names the network Solana for chain id %i', (chainId) => {
        renderDetail(createActivity({ chain_id: chainId }));

        expect(screen.getByText('Solana')).toBeTruthy();
        expect(screen.getByTestId('chain-icon').getAttribute('data-chain-id')).toBe(String(chainId));
    });
});
