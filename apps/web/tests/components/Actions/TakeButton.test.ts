// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent } from '@tests/fixtures/components.js';

import type { BetsActivity, PerpsActivity, SwapActivity } from '#/providers/types/Firefly.js';

const { flags, session, openCommentCompose, openLoginModalWithGuard, enqueueErrorMessage, fetchQuery } = vi.hoisted(
    () => ({
        flags: { comments: true },
        session: { isLogin: true },
        openCommentCompose: vi.fn(),
        openLoginModalWithGuard: vi.fn(),
        enqueueErrorMessage: vi.fn(),
        fetchQuery: vi.fn(),
    }),
);

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flags }));
vi.mock('#/controllers/openOrbCommentCompose.js', () => ({ openCommentCompose }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => session.isLogin }));
vi.mock('@tanstack/react-query', () => ({
    useQuery: () => ({ data: undefined }),
    useQueryClient: () => ({ fetchQuery }),
    queryOptions: (options: unknown) => options,
    skipToken: Symbol('skipToken'),
}));
vi.mock('#/providers/firefly/prediction/getEventDetail.js', () => ({ getEventDetail: vi.fn() }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children?: ReactNode }) => children,
}));

// Siblings in the action rows that the visibility checks ignore.
vi.mock('#/components/Actions/LikeButton.js', () => ({ LikeButton: NullComponent }));
vi.mock('#/components/Actions/Bookmark.js', () => ({ Bookmark: NullComponent }));
vi.mock('#/components/Actions/ShareAction.js', () => ({ ShareAction: NullComponent }));
vi.mock('#/components/Tips/index.js', () => ({ Tips: NullComponent }));
vi.mock('#/components/MoreActionMenu.js', () => ({ MoreActionMenu: NullComponent }));
vi.mock('#/components/TokenProfile/SwapButton.js', () => ({ SwapButton: NullComponent }));
vi.mock('#/components/Prediction/getPolymarketSharePayload.js', () => ({ getActivityShareImagePayload: () => null }));
vi.mock('#/components/Perps/hooks/useOpenPerpsOrder.js', () => ({ useOpenPerpsOrder: () => vi.fn() }));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { setQueryData: vi.fn() } }));
vi.mock('#/hooks/useFireflyIdentity.js', () => ({ useFireflyIdentity: () => null }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => 'en' }));
vi.mock('#/hooks/useShareUrl.js', () => ({ useShareUrl: (url: string) => url }));
vi.mock('#/hooks/useShortShareUrl.js', () => ({ useShortShareUrl: () => ({ register: vi.fn() }) }));
vi.mock('#/hooks/useTogglePredictionBookmark.js', () => ({
    useTogglePredictionBookmark: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { TakeButton } from '#/components/Actions/TakeButton.js';
import { PerpsActions } from '#/components/Perps/PerpsActions.js';
import { PredictionActivityAction } from '#/components/Prediction/PredictionActivityAction.js';
import { SwapActions } from '#/components/Swap/SwapActions.js';

const WALLET = '0x1111111111111111111111111111111111111111';
const TX_HASH = `0x${'ab'.repeat(32)}`;
const ZERO_HASH = `0x${'0'.repeat(64)}`;

const BET = {
    platform: 'polymarket',
    topicId: 'israel-iraq',
    transactionHash: TX_HASH,
    proxyWallet: WALLET,
    owner: WALLET,
    wallet: WALLET,
    conditionId: '0xc0ffee',
    asset: '123',
    side: 'buy',
    outcome: 'Yes',
    outcomeIndex: 0,
    price: '0.5',
    size: '10',
    timestamp: 1_700_000_000,
    title: 'Israel military action against Iraq?',
    icon: '',
} as unknown as BetsActivity;

const PERPS = {
    tx_key: TX_HASH,
    hash: TX_HASH,
    owner: WALLET,
    wallet: WALLET,
    coin: 'BTC',
    asset: '0',
    side: 'long',
    dir: 'Open Long',
    action: 'Open',
    total_sz: '1',
    avg_px: '62331',
    leverage_setting: '10.00',
    fee: '0.1',
    fee_token: 'USDC',
    closed_pnl: '0',
    tids: ['1'],
    oids: ['2'],
    event_at: 1_700_000_000,
} as unknown as PerpsActivity;

const TOKEN = {
    symbol: 'USDC',
    name: 'USD Coin',
    decimal: 6,
    amount_str: '1000000',
    amount_num: '1',
    amount_usd: '1',
    address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
};

const SWAP = {
    owner: WALLET,
    chain_id: 1,
    tx_status: 'success',
    hash: TX_HASH,
    router_address: '',
    dex_name: 'Uniswap',
    timestamp: '1700000000',
    from_token: { ...TOKEN, symbol: 'MASK', name: 'Mask Network', address: `0x${'69'.repeat(20)}` },
    to_token: TOKEN,
    type: 'swap',
    is_cross_chain: false,
    to_chain_id: 1,
} as unknown as SwapActivity;

const queryTakeButton = () => screen.queryByRole('button', { name: 'Share your take' });

beforeEach(() => {
    flags.comments = true;
    session.isLogin = true;
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('Take button visibility on the trade cells', () => {
    test.each([
        ['Prediction', () => createElement(PredictionActivityAction, { activity: BET })],
        ['Perps', () => createElement(PerpsActions, { activity: PERPS })],
        ['Swap', () => createElement(SwapActions, { activity: SWAP })],
    ])('%s cell shows it for a describable trade', (_name, element) => {
        render(element());
        expect(queryTakeButton()).toBeTruthy();
    });

    test.each([
        ['Prediction', () => createElement(PredictionActivityAction, { activity: BET })],
        ['Perps', () => createElement(PerpsActions, { activity: PERPS })],
        ['Swap', () => createElement(SwapActions, { activity: SWAP })],
    ])('%s cell hides it while Takes are disabled', (_name, element) => {
        flags.comments = false;
        render(element());
        expect(queryTakeButton()).toBeNull();
    });

    test.each([
        [
            'Prediction without a tx hash',
            () => createElement(PredictionActivityAction, { activity: { ...BET, transactionHash: '0xopen' } }),
        ],
        [
            'Opinion prediction',
            () =>
                createElement(PredictionActivityAction, { activity: { ...BET, platform: 'opinion' } as BetsActivity }),
        ],
        [
            'Perps with an all-zero hash',
            () => createElement(PerpsActions, { activity: { ...PERPS, hash: ZERO_HASH, tx_key: 'tid:1' } }),
        ],
        [
            'Perps without the asset index',
            () => createElement(PerpsActions, { activity: { ...PERPS, asset: undefined } }),
        ],
        ['Swap intent', () => createElement(SwapActions, { activity: SWAP, isIntent: true })],
        [
            'Swap bridging into a non-EVM native coin',
            () =>
                createElement(SwapActions, {
                    activity: {
                        ...SWAP,
                        is_cross_chain: true,
                        to_chain_id: 501,
                        to_token: { ...TOKEN, decimal: 9, address: '' },
                    } as SwapActivity,
                }),
        ],
    ])('%s hides it', (_name, element) => {
        render(element());
        expect(queryTakeButton()).toBeNull();
    });
});

describe('TakeButton', () => {
    const payload = { lpt1Tags: ['ltp1'], lpt1Attributes: [] };

    test('opens the Take composer with the built payload', async () => {
        const buildPayload = vi.fn().mockResolvedValue(payload);
        render(createElement(TakeButton, { buildPayload }));
        fireEvent.click(queryTakeButton()!);
        await waitFor(() => expect(openCommentCompose).toHaveBeenCalledWith(payload));
        expect(openLoginModalWithGuard).not.toHaveBeenCalled();
    });

    test('asks a signed-out user to log in without building the payload', async () => {
        session.isLogin = false;
        const buildPayload = vi.fn().mockResolvedValue(payload);
        render(createElement(TakeButton, { buildPayload }));
        fireEvent.click(queryTakeButton()!);
        await waitFor(() => expect(openLoginModalWithGuard).toHaveBeenCalled());
        expect(buildPayload).not.toHaveBeenCalled();
        expect(openCommentCompose).not.toHaveBeenCalled();
    });

    test('shows the error toast and keeps the composer closed when the payload fails', async () => {
        const buildPayload = vi.fn().mockRejectedValue(new Error('no event'));
        render(createElement(TakeButton, { buildPayload }));
        fireEvent.click(queryTakeButton()!);
        await waitFor(() => expect(enqueueErrorMessage).toHaveBeenCalled());
        expect(openCommentCompose).not.toHaveBeenCalled();
    });

    test('a prediction Take resolves the event before composing; an unresolved event is an error', async () => {
        fetchQuery.mockResolvedValueOnce(null);
        render(createElement(PredictionActivityAction, { activity: BET }));
        fireEvent.click(queryTakeButton()!);
        await waitFor(() => expect(enqueueErrorMessage).toHaveBeenCalled());
        expect(fetchQuery).toHaveBeenCalledWith(
            // The source-language event, whatever the viewer's locale: its title is written on-chain.
            expect.objectContaining({ queryKey: ['Prediction', 'event', 'polymarket:canonical', 'israel-iraq'] }),
        );
        expect(openCommentCompose).not.toHaveBeenCalled();

        fetchQuery.mockResolvedValueOnce({
            id: '31552',
            slug: 'israel-iraq',
            title: 'Israel x Iraq',
            platform: 'polymarket',
            markets: [{ conditionId: '0xc0ffee', version: 'v1' }],
        });
        fireEvent.click(queryTakeButton()!);
        await waitFor(() => expect(openCommentCompose).toHaveBeenCalledTimes(1));
        expect(openCommentCompose.mock.lastCall?.[0].lpt1Tags).toContain('ltp1/type/polymarket-trade');
    });
});
