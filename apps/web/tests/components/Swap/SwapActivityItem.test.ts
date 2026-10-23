// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createSwapActivity } from '@tests/fixtures/swapActivity.js';

import type { SwapActivity, SwapToken, SwapTradeType } from '#/providers/types/Firefly.js';

const { captureSwapActions } = vi.hoisted(() => ({
    captureSwapActions: vi.fn(),
}));

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }),
}));
vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('@dimensiondev/ui/ClickableArea', () => ({
    ClickableArea: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));
vi.mock('@dimensiondev/ui/DisableScrollRestore', () => ({ useDisableScrollRestore: () => false }));
vi.mock('@dimensiondev/ui/EnsName', () => ({
    EnsName: ({ ens }: { ens: string }) => createElement('span', null, ens),
}));
vi.mock('@dimensiondev/ui/ShareButtonWithAnimation', () => ({
    ShareButtonWithAnimationContext: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock('framer-motion', () => ({
    motion: {
        article: ({
            animate: _animate,
            children,
            exit: _exit,
            initial: _initial,
            ...props
        }: HTMLAttributes<HTMLElement> & {
            animate?: unknown;
            exit?: unknown;
            initial?: unknown;
        }) => createElement('article', props, children),
    },
}));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => null }));
vi.mock('@dimensiondev/ui/ChainIcon', () => ({ ChainIcon: () => null }));
vi.mock('#/components/Image.js', () => ({
    Image: ({ alt }: { alt: string }) => createElement('img', { alt }),
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children?: ReactNode; href: string }) => createElement('a', { href }, children),
}));
vi.mock('#/components/ProfileBadges/index.js', () => ({ ProfileBadges: () => null }));
vi.mock('#/components/Swap/SwapActions.js', () => ({
    SwapActions: (props: { activity: SwapActivity; showTrade?: boolean }) => {
        captureSwapActions(props);
        return createElement('div', { 'data-show-trade': String(props.showTrade), 'data-testid': 'swap-actions' });
    },
}));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: () => null }));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({ TokenIcon: () => null }));
vi.mock('#/components/WalletBaseMoreAction.js', () => ({ WalletBaseMoreAction: () => null }));
vi.mock('#/helpers/getEnsNameFromDisplayInfo.js', () => ({ getEnsNameFromDisplayInfo: () => null }));
vi.mock('#/helpers/getProfileUrl.js', () => ({ getProfileUrl: () => '/profile' }));
vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({ getStampAvatarByProfileId: () => '' }));
vi.mock('#/helpers/getWalletProfileAvatar.js', () => ({ getWalletProfileAvatar: () => '' }));
vi.mock('@dimensiondev/web3/resolvers/resolveTokenPageUrl', () => ({
    resolveTokenPageUrl: ({ identity }: { identity: string }) => `/token/${identity}`,
}));
vi.mock('#/helpers/resolveTxPageUrl.js', () => ({ resolveTxPageUrl: () => '/tx' }));
vi.mock('#/helpers/stopEvent.js', () => ({ stopPropagation: vi.fn() }));
vi.mock('#/providers/telemetry/captureSwapEvent.js', () => ({ captureSwapEvent: vi.fn() }));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: { use: { setScrollIndex: () => vi.fn() } },
}));

import { SwapActivityHeader } from '#/components/Swap/SwapActivityHeader.js';
import { SwapActivityItem } from '#/components/Swap/SwapActivityItem.js';
import { resolveSwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';

function createToken(overrides: Partial<SwapToken> = {}): SwapToken {
    return {
        address: '0xtarget',
        symbol: 'TARGET',
        name: 'Target Coin',
        logo: '',
        amount_str: '4000000',
        amount_num: '4',
        amount_usd: '48',
        decimal: 6,
        price: '12.34',
        history_price: '7.5',
        price_change_24h: '1.23',
        ...overrides,
    };
}

const FROM_TOKEN = createToken({
    address: '0xfrom',
    symbol: 'FROM',
    name: 'From Coin',
    amount_num: '2',
    amount_usd: '20',
});
const TO_TOKEN = createToken({
    address: '0xto',
    symbol: 'TO',
    name: 'To Coin',
    amount_num: '3',
    amount_usd: '36',
});

function createActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return createSwapActivity({
        router_address: '0x2222222222222222222222222222222222222222',
        dex_name: 'Uniswap',
        dex_logo: 'https://example.com/uniswap.png',
        from_token: FROM_TOKEN,
        to_token: TO_TOKEN,
        type: 'buy',
        target_token: createToken(),
        to_chain_id: 1,
        ...overrides,
    });
}

function renderHeader(activity: SwapActivity) {
    const presentation = resolveSwapActivityPresentation(activity);
    expect(presentation).not.toBeNull();
    const { container } = render(createElement(SwapActivityHeader, { activity, presentation: presentation! }));
    const row = container.querySelector('[data-testid="swap-activity-summary"]');
    expect(row).not.toBeNull();
    return row!;
}

afterEach(() => {
    cleanup();
    captureSwapActions.mockReset();
});

describe('SwapActivityHeader', () => {
    test('renders the complete buy header', () => {
        const row = renderHeader(createActivity());

        expect(screen.getByText('Bought')).toBeTruthy();
        expect(screen.getByText('TARGET')).toBeTruthy();
        expect(screen.getByText('Uniswap')).toBeTruthy();
        expect(row.textContent).toBe('Bought$30 TARGET at $7.50 on Uniswap');
    });

    test('renders a sell as one sentence', () => {
        const row = renderHeader(createActivity({ type: 'sell' }));

        expect(row.textContent).toBe('Sold$30 TARGET at $7.50 on Uniswap');
    });

    test('drops the value when the token amount is unknown', () => {
        const row = renderHeader(createActivity({ target_token: createToken({ amount_num: '' }) }));

        expect(row.textContent).toBe('BoughtTARGET at $7.50 on Uniswap');
    });

    test('drops the value and the price when the historical price is unknown', () => {
        const row = renderHeader(createActivity({ target_token: createToken({ history_price: '' }) }));

        expect(row.textContent).toBe('BoughtTARGET on Uniswap');
    });

    test('drops the platform when the dex is unknown', () => {
        const row = renderHeader(createActivity({ dex_name: '' }));

        expect(row.textContent).toBe('Bought$30 TARGET at $7.50');
    });

    test.each([
        ['swap', false, 'Swapped'],
        ['bridge', true, 'Bridged'],
    ] as const)('renders a %s as a from/to sentence', (_kind, isCrossChain, label) => {
        const row = renderHeader(createActivity({ type: 'swap', is_cross_chain: isCrossChain }));

        expect(screen.getByText(label)).toBeTruthy();
        expect(row.textContent).toBe(`${label}$30 FROM to TO on Uniswap`);
    });

    test('renders a swap without a value when the token amount is unknown', () => {
        const row = renderHeader(createActivity({ type: 'swap', target_token: createToken({ amount_num: '' }) }));

        expect(row.textContent).toBe('SwappedFROM to TO on Uniswap');
    });

    test('uses regular weight and the main text colour for every piece of the sentence', () => {
        const row = renderHeader(createActivity());

        expect(row.querySelector('.font-semibold, .font-medium, .font-bold, .text-second')).toBeNull();
        expect(screen.getByText('Bought').className).toContain('font-normal');
    });

    test('does not expose a router address for a legacy unknown type', () => {
        const routerAddress = '0x2222222222222222222222222222222222222222';
        renderHeader(
            createActivity({
                dex_name: '',
                router_address: routerAddress,
                type: 'trade' as unknown as SwapTradeType,
            }),
        );

        expect(screen.getByText('Swapped')).toBeTruthy();
        expect(screen.queryByText(routerAddress)).toBeNull();
    });
});

describe('SwapActivityItem', () => {
    test.each([
        ['1.23', '+1.23%'],
        ['-4.56', '-4.56%'],
    ] as const)('renders sell target market data with a %s change', (priceChange, expectedChange) => {
        const activity = createActivity({
            type: 'sell',
            target_token: createToken({ price_change_24h: priceChange }),
        });

        render(createElement(SwapActivityItem, { activity }));

        expect(screen.getByText('$12.34')).toBeTruthy();
        expect(screen.getByText(expectedChange)).toBeTruthy();
    });

    test('renders both token cards for a swap', () => {
        render(createElement(SwapActivityItem, { activity: createActivity({ type: 'swap' }) }));

        expect(screen.getByText('From Coin')).toBeTruthy();
        expect(screen.getByText('To Coin')).toBeTruthy();
    });

    test.each(['', '   '])('skips a token card when its address is %j and its labels are blank', (address) => {
        const activity = createActivity({
            type: 'swap',
            from_token: createToken({ address, symbol: '', name: '' }),
        });

        const { container } = render(createElement(SwapActivityItem, { activity }));

        expect(container.querySelectorAll('a[href^="/token/"]')).toHaveLength(1);
        expect(container.querySelector('a[href="/token/TO"]')).not.toBeNull();
        expect(screen.getByText('To Coin')).toBeTruthy();
        expect(screen.getByTestId('swap-actions')).toBeTruthy();
    });

    test.each(['', '   '])(
        'skips the activity when no token card has a usable identity and an address is %j',
        (address) => {
            const invalidToken = createToken({ address, symbol: '', name: '' });
            const activity = createActivity({
                type: 'swap',
                from_token: invalidToken,
                to_token: invalidToken,
            });

            const { container } = render(createElement(SwapActivityItem, { activity }));

            expect(container.firstChild).toBeNull();
            expect(captureSwapActions).not.toHaveBeenCalled();
        },
    );

    test('falls back to both amount cards when the target token has no usable identity', () => {
        const activity = createActivity({
            type: 'buy',
            target_token: createToken({ address: '', symbol: '', name: '' }),
        });

        render(createElement(SwapActivityItem, { activity }));

        expect(screen.getByText('From Coin')).toBeTruthy();
        expect(screen.getByText('To Coin')).toBeTruthy();
        expect(screen.getByTestId('swap-actions')).toBeTruthy();
    });

    test('passes showTrade=false to actions on a matching token surface', () => {
        const activity = createActivity();

        render(
            createElement(SwapActivityItem, {
                activity,
                surface: 'token',
                tokenAddress: FROM_TOKEN.address,
                tokenChainId: activity.chain_id,
            }),
        );

        expect(captureSwapActions).toHaveBeenCalledWith(expect.objectContaining({ activity, showTrade: false }));
        expect(screen.getByTestId('swap-actions').getAttribute('data-show-trade')).toBe('false');
    });

    test('uses the real token address for navigation when the symbol is address-like', () => {
        const actualAddress = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
        const addressLikeSymbol = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
        const activity = createActivity({
            target_token: createToken({ address: actualAddress, symbol: addressLikeSymbol }),
        });

        const { container } = render(createElement(SwapActivityItem, { activity }));

        expect(container.querySelector(`a[href="/token/${actualAddress}"]`)).not.toBeNull();
        expect(container.querySelector(`a[href="/token/${addressLikeSymbol}"]`)).toBeNull();
    });
});
