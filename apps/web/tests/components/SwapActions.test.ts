// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { SwapActivity } from '#/providers/types/Firefly.js';

const { captureSwapProps } = vi.hoisted(() => ({
    captureSwapProps: vi.fn(),
}));

vi.mock('@dimensiondev/assets/lightning-sharp.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/mirror.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/share-image.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/hooks/useAsyncFn', () => ({
    useAsyncFn: () => [{ loading: false }, vi.fn()],
}));
vi.mock('@tanstack/react-query', () => ({
    useQuery: () => ({ data: undefined }),
}));
vi.mock('#/components/Actions/LikeButton.js', () => ({ LikeButton: () => null }));
vi.mock('#/components/MoreActionMenu.js', () => ({ MoreActionMenu: () => null }));
vi.mock('#/components/TokenProfile/SwapButton.js', () => ({
    SwapButton: ({ children, swapProps }: { children?: ReactNode; swapProps: unknown }) => {
        captureSwapProps(swapProps);
        return createElement('button', null, children);
    },
}));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { setQueryData: vi.fn() } }));
vi.mock('#/helpers/resolveSwapActivityStatus.js', () => ({
    isSwapIntentActivity: (_activity: unknown, isIntent: boolean) => isIntent,
}));
vi.mock('#/helpers/resolveTxPageUrl.js', () => ({ resolveTxPageUrl: () => '/tx' }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => true }));
vi.mock('#/hooks/useShareUrl.js', () => ({ useShareUrl: (url: string) => url }));
vi.mock('#/hooks/useShortShareUrl.js', () => ({ useShortShareUrl: () => ({ register: vi.fn() }) }));

import { SwapActions } from '#/components/Swap/SwapActions.js';

const baseActivity = {
    chain_id: 1,
    from_token: { address: '0xfrom' },
    hash: '0xhash',
    is_cross_chain: false,
    to_chain_id: 1,
    to_token: { address: '0xto' },
    type: 'swap',
    target_token: { address: '0xto' },
} as unknown as SwapActivity;

function renderActions(activity: SwapActivity) {
    render(createElement(SwapActions, { activity, isIntent: true }));
    return captureSwapProps.mock.lastCall?.[0];
}

afterEach(() => {
    cleanup();
    captureSwapProps.mockReset();
});

describe('SwapActions', () => {
    test('labels the action as Trade and reverses same-chain sell parameters', () => {
        const swapProps = renderActions({ ...baseActivity, type: 'sell' });

        expect(screen.getByRole('button', { name: 'Trade' })).toBeTruthy();
        expect(swapProps).toMatchObject({
            chainId: 1,
            fromToken: '0xto',
            toChainId: 1,
            toToken: '0xfrom',
        });
    });

    test('falls back to the source chain when reversing a sell without to_chain_id', () => {
        const swapProps = renderActions({ ...baseActivity, to_chain_id: undefined, type: 'sell' });

        expect(swapProps).toMatchObject({
            chainId: 1,
            fromToken: '0xto',
            toChainId: 1,
            toToken: '0xfrom',
        });
    });

    test('reverses the source and destination chains with sell parameters', () => {
        const swapProps = renderActions({ ...baseActivity, to_chain_id: 137, type: 'sell' });

        expect(swapProps).toMatchObject({
            chainId: 137,
            fromToken: '0xto',
            toChainId: 1,
            toToken: '0xfrom',
        });
    });

    test('preserves cross-chain sell parameters', () => {
        const swapProps = renderActions({ ...baseActivity, is_cross_chain: true, to_chain_id: 137, type: 'sell' });

        expect(swapProps).toMatchObject({
            chainId: 1,
            fromToken: '0xfrom',
            toChainId: 137,
            toToken: '0xto',
        });
    });

    test('preserves legacy parameters when a sell response has no target token', () => {
        const swapProps = renderActions({ ...baseActivity, target_token: null, type: 'sell' });

        expect(swapProps).toMatchObject({
            chainId: 1,
            fromToken: '0xfrom',
            toChainId: 1,
            toToken: '0xto',
        });
    });

    test.each(['buy', 'swap', 'SELL', undefined])('preserves parameters for type %s', (type) => {
        const swapProps = renderActions({ ...baseActivity, type: type as SwapActivity['type'] });

        expect(swapProps).toMatchObject({
            chainId: 1,
            fromToken: '0xfrom',
            toChainId: 1,
            toToken: '0xto',
        });
    });

    test('hides only the Trade action on token timelines', () => {
        render(createElement(SwapActions, { activity: baseActivity, isIntent: true, showTrade: false }));

        expect(screen.queryByRole('button', { name: 'Trade' })).toBeNull();
        expect(captureSwapProps).not.toHaveBeenCalled();
    });
});
