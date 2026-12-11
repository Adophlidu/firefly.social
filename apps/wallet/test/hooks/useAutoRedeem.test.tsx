/// @vitest-environment jsdom

import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import type { PolymarketPositionV2 } from '@dimensiondev/types/firefly';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPolymarketProfileBalanceQueryKey } from '#/helpers/polymarketBalanceCorrections.js';
import { getPositionsQueryKeys } from '#/helpers/polymarketPositionsCache.js';
import { type AutoRedeemMutationResult, useAutoRedeem } from '#/hooks/useAutoRedeem.js';
import type { PolymarketAccountData } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

const mocks = vi.hoisted(() => ({
    challenge: vi.fn(),
    submit: vi.fn(),
    getPositions: vi.fn(),
    batchClaim: vi.fn(),
    signMessage: vi.fn(),
    bridgeRequest: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    enqueueErrorMessage: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: mocks.bridgeRequest },
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
    enqueueErrorMessage: mocks.enqueueErrorMessage,
}));
vi.mock('#/hooks/useSignMessageWithPrivy.js', () => ({ useSignMessageWithPrivy: () => mocks.signMessage }));
// A bare jotai store: the hook only flips the embedded-wallet atom, and the app store logs on load.
vi.mock('#/store/index.js', async () => {
    const { createStore } = await import('jotai');
    return { store: createStore() };
});
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        polymarketAutoRedeemChallenge: mocks.challenge,
        polymarketSetAutoRedeem: mocks.submit,
        getPolymarketPositions: mocks.getPositions,
        polymarketBatchClaimV2: mocks.batchClaim,
    }),
}));
vi.mock('#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js', () => ({
    getPolymarketWithdrawableAmountQueryOptions: (proxyAddress: string) => ({
        queryKey: ['polymarket-withdrawable-amount', proxyAddress.toLowerCase()],
    }),
}));
vi.mock('#/queries/polymarket/getPolymarketUserValueQueryOptions.js', () => ({
    getPolymarketUserValueQueryOptions: (proxyAddress: string) => ({
        queryKey: ['polymarket-user-value', proxyAddress.toLowerCase()],
    }),
}));

const PROXY = '0x00000000000000000000000000000000000000aa';
type Action = 'enable' | 'disable';

/** The one-time message the backend issues per action; the wallet signs it verbatim. */
const challengeFor = (action: Action) => `Polymarket auto-redeem authorization\nAction: ${action}`;
const SIGNATURE = '0xsig';
const ACCOUNT_KEY = getPolymarketAccountQueryOptions().queryKey;
const PROCEEDS_KEY = ['polymarket-claimable-proceeds', PROXY];
const BALANCE_KEY = getPolymarketProfileBalanceQueryKey(PROXY);
const HISTORY_REDEEMABLE_KEY = ['polymarket-history-redeemable', PROXY, 'TIMESTAMP'];
const HISTORY_CLOSED_KEY = ['polymarket-history-closed-positions', PROXY, 'TIMESTAMP'];
const USER_ACTIVITY_KEY = ['polymarket-user-activity', PROXY];
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function makeRedeemablePosition(overrides: Partial<PolymarketPositionV2> = {}): PolymarketPositionV2 {
    return {
        proxyWallet: PROXY,
        asset: '1001',
        conditionId: '0xcond1',
        size: 10,
        avgPrice: 0.4,
        initialValue: 4,
        currentValue: 10,
        cashPnl: 6,
        percentPnl: 150,
        totalBought: 10,
        realizedPnl: 0,
        percentRealizedPnl: 0,
        curPrice: 1,
        redeemable: true,
        mergeable: false,
        title: 'Market 1',
        slug: 'market-1',
        icon: '',
        eventSlug: 'event-1',
        outcome: 'Yes',
        outcomeIndex: 1,
        oppositeOutcome: 'No',
        oppositeAsset: '1000',
        endDate: '2026-12-10',
        negativeRisk: false,
        ...overrides,
    };
}

let root: Root;
let queryClient: QueryClient;
let account: PolymarketAccountData;
let latest: ReturnType<typeof useAutoRedeem> | undefined;
let onSuccess: ReturnType<typeof vi.fn<(result: AutoRedeemMutationResult) => void>>;
const refetched = {
    account: vi.fn(),
    current: vi.fn(),
    closed: vi.fn(),
    proceeds: vi.fn(),
    balance: vi.fn(),
    withdrawable: vi.fn(),
    userValue: vi.fn(),
    historyRedeemable: vi.fn(),
    historyClosed: vi.fn(),
    userActivity: vi.fn(),
};

function Harness() {
    // Keep the home and history queries active like the rendered Predictions tabs do.
    useQuery({ queryKey: PROCEEDS_KEY });
    useQuery({ queryKey: HISTORY_REDEEMABLE_KEY });
    useQuery({ queryKey: HISTORY_CLOSED_KEY });
    useQuery({ queryKey: USER_ACTIVITY_KEY });
    latest = useAutoRedeem(account, onSuccess);
    return null;
}

function seed(queryKey: readonly unknown[], queryFn: () => Promise<unknown>) {
    queryClient.setQueryDefaults(queryKey, { queryFn });
    queryClient.setQueryData(queryKey, 'cached');
}

async function render(autoRedeemEnabled: boolean) {
    account = {
        address: '0x00000000000000000000000000000000000000bb',
        proxyAddress: PROXY,
        depositAddress: PROXY,
        auto_redeem_enabled: autoRedeemEnabled,
    };
    onSuccess = vi.fn();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    queryClient.setQueryDefaults(ACCOUNT_KEY, { queryFn: refetched.account });
    queryClient.setQueryData(ACCOUNT_KEY, account);
    const positions = getPositionsQueryKeys(PROXY);
    seed(positions.current, refetched.current);
    seed(positions.closed, refetched.closed);
    seed(PROCEEDS_KEY, refetched.proceeds);
    seed(BALANCE_KEY, refetched.balance);
    seed(['polymarket-withdrawable-amount', PROXY], refetched.withdrawable);
    seed(['polymarket-user-value', PROXY], refetched.userValue);
    seed(HISTORY_REDEEMABLE_KEY, refetched.historyRedeemable);
    seed(HISTORY_CLOSED_KEY, refetched.historyClosed);
    seed(USER_ACTIVITY_KEY, refetched.userActivity);
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <Harness />
            </QueryClientProvider>,
        );
    });
}

async function toggle(action: Action) {
    await act(async () => {
        await latest!.mutateAsync(action).catch(() => {});
    });
}

function autoRedeemEnabled() {
    return queryClient.getQueryData<PolymarketAccountData>(ACCOUNT_KEY)?.auto_redeem_enabled;
}

/** The copy a toast node renders to. */
function text(node: ReactNode) {
    return renderToStaticMarkup(<I18nProvider i18n={i18n}>{node}</I18nProvider>).replace(/<!-- -->/g, '');
}

describe('useAutoRedeem', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.loadAndActivate({ locale: 'en', messages: {} });
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    });

    beforeEach(() => {
        root = createRoot(document.createElement('div'));
        for (const mock of Object.values(mocks)) mock.mockReset();
        for (const mock of Object.values(refetched)) {
            mock.mockReset();
            mock.mockResolvedValue('fresh');
        }
        mocks.bridgeRequest.mockResolvedValue(undefined);
        mocks.challenge.mockImplementation(async (action: Action) => ({
            message: challengeFor(action),
            expires_at: 1,
        }));
        mocks.submit.mockResolvedValue({ hash: '0xhash', status: 'success', error_message: null });
        mocks.getPositions.mockResolvedValue({ positions: [], nextCursor: null });
        mocks.batchClaim.mockResolvedValue({ hash: '0xclaimhash', status: 'success' });
    });

    afterEach(() => {
        act(() => root.unmount());
        latest = undefined;
    });

    it('enables and batch-settles both winning and losing pending redeemable positions with one signature', async () => {
        const embeddedWalletUIWhileSigning: boolean[] = [];
        mocks.signMessage.mockImplementation(async () => {
            embeddedWalletUIWhileSigning.push(store.get(showEmbeddedWalletUIAtom));
            return SIGNATURE;
        });
        const winPosition = makeRedeemablePosition({
            asset: '691710415968624017976302184132437567308557272585017981982245752127161892865',
            conditionId: '0xwin',
            size: 31.1567,
            outcomeIndex: 1,
            curPrice: 1,
            cashPnl: 21.58,
        });
        const lossPosition = makeRedeemablePosition({
            asset: '454884268256053128052632466890216745517636627006265983570981035296801423360',
            conditionId: '0xloss',
            size: 18.5961,
            outcomeIndex: 0,
            curPrice: 0,
            currentValue: 0,
            cashPnl: -9.67,
            percentPnl: -100,
        });
        mocks.getPositions.mockResolvedValueOnce({
            positions: [winPosition, lossPosition],
            nextCursor: null,
        });
        await render(false);

        await toggle('enable');

        expect(mocks.challenge).toHaveBeenCalledWith('enable');
        expect(mocks.signMessage).toHaveBeenCalledTimes(1);
        expect(mocks.signMessage).toHaveBeenCalledWith(challengeFor('enable'), account.address);
        expect(mocks.submit).toHaveBeenCalledWith('enable', {
            original_message: challengeFor('enable'),
            signature_message: SIGNATURE,
        });
        expect(mocks.getPositions).toHaveBeenCalledWith(PROXY, {
            status: 'REDEEMABLE',
            cursor: null,
            limit: 200,
        });
        expect(mocks.batchClaim).toHaveBeenCalledTimes(1);
        expect(mocks.batchClaim).toHaveBeenCalledWith({
            items: [
                {
                    condition_id: '0xwin',
                    negative_risk: false,
                    token_id: '691710415968624017976302184132437567308557272585017981982245752127161892865',
                    amount: [0, 31_156_700],
                },
                {
                    condition_id: '0xloss',
                    negative_risk: false,
                    token_id: '454884268256053128052632466890216745517636627006265983570981035296801423360',
                    amount: [18_596_100, 0],
                },
            ],
            original_message: challengeFor('enable'),
            signature_message: SIGNATURE,
        });
        expect(embeddedWalletUIWhileSigning).toEqual([false]);
        expect(store.get(showEmbeddedWalletUIAtom)).toBe(true);

        expect(autoRedeemEnabled()).toBe(true);
        expect(refetched.account).not.toHaveBeenCalled();
        expect(refetched.current).toHaveBeenCalledTimes(1);
        expect(refetched.closed).toHaveBeenCalledTimes(1);
        expect(refetched.proceeds).toHaveBeenCalledTimes(1);
        expect(refetched.balance).toHaveBeenCalledTimes(1);
        expect(refetched.withdrawable).toHaveBeenCalledTimes(1);
        expect(refetched.userValue).toHaveBeenCalledTimes(1);
        expect(refetched.historyRedeemable).toHaveBeenCalledTimes(1);
        expect(refetched.historyClosed).toHaveBeenCalledTimes(1);
        expect(refetched.userActivity).toHaveBeenCalledTimes(1);
        expect(mocks.bridgeRequest).toHaveBeenCalledWith(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
            type: 'position-operation',
            data: { action: 'settle-markets', address: PROXY },
        });

        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(text(mocks.enqueueSuccessMessage.mock.calls[0][0])).toBe(
            '🎉 Auto Redeem enabled. All pending positions settled.',
        );
        expect(onSuccess).toHaveBeenCalledWith({
            response: { hash: '0xhash', status: 'success', error_message: null },
            catchUp: 'settled',
        });
    });

    it('enables without calling batchClaim when there are no pending redeemable positions', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        await render(false);

        await toggle('enable');

        expect(mocks.getPositions).toHaveBeenCalledTimes(1);
        expect(mocks.batchClaim).not.toHaveBeenCalled();
        expect(autoRedeemEnabled()).toBe(true);
        expect(text(mocks.enqueueSuccessMessage.mock.calls[0][0])).toBe('🎉 Auto Redeem enabled.');
        expect(onSuccess).toHaveBeenCalledWith({
            response: { hash: '0xhash', status: 'success', error_message: null },
            catchUp: 'empty',
        });
    });

    it('paginates, deduplicates, and chunks large pending redeemable lists into batches of 20', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        const page1 = Array.from({ length: 15 }, (_, index) =>
            makeRedeemablePosition({ asset: `tok-${index}`, conditionId: `0xcond-${index}` }),
        );
        // Includes one duplicate token id from page1 plus 10 fresh positions → 25 unique items → 20 + 5.
        const page2 = [
            makeRedeemablePosition({ asset: 'tok-0', conditionId: '0xcond-0' }),
            ...Array.from({ length: 10 }, (_, index) =>
                makeRedeemablePosition({ asset: `tok-${index + 15}`, conditionId: `0xcond-${index + 15}` }),
            ),
        ];
        mocks.getPositions
            .mockResolvedValueOnce({ positions: page1, nextCursor: 'cursor-2' })
            .mockResolvedValueOnce({ positions: page2, nextCursor: null });
        await render(false);

        await toggle('enable');

        expect(mocks.getPositions).toHaveBeenCalledTimes(2);
        expect(mocks.getPositions).toHaveBeenNthCalledWith(2, PROXY, {
            status: 'REDEEMABLE',
            cursor: 'cursor-2',
            limit: 200,
        });
        expect(mocks.batchClaim).toHaveBeenCalledTimes(2);
        expect(mocks.batchClaim.mock.calls[0][0].items).toHaveLength(20);
        expect(mocks.batchClaim.mock.calls[1][0].items).toHaveLength(5);
        expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ catchUp: 'settled' }));
    });

    it('skips confirming settlements and reports partial catch-up while keeping auto redeem enabled', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        mocks.getPositions.mockResolvedValueOnce({
            positions: [
                makeRedeemablePosition({ asset: 'settled-1', conditionId: '0xsettled', curPrice: 1 }),
                makeRedeemablePosition({ asset: 'confirming-1', conditionId: '0xconfirming', curPrice: 0.5 }),
            ],
            nextCursor: null,
        });
        await render(false);

        await toggle('enable');

        expect(mocks.batchClaim).toHaveBeenCalledTimes(1);
        expect(mocks.batchClaim.mock.calls[0][0].items.map((x: { token_id?: string }) => x.token_id)).toEqual([
            'settled-1',
        ]);
        expect(autoRedeemEnabled()).toBe(true);
        const [title, options] = mocks.enqueueSuccessMessage.mock.calls[0];
        expect(text(title)).toBe('Auto Redeem enabled.');
        expect(text(options.description)).toBe(
            'Some pending positions could not be settled automatically. You can still claim or close them manually.',
        );
        expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ catchUp: 'partial' }));
    });

    it('keeps auto redeem enabled and tells the user to claim manually if batch catch-up fails', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        mocks.getPositions.mockResolvedValueOnce({
            positions: [makeRedeemablePosition()],
            nextCursor: null,
        });
        mocks.batchClaim.mockRejectedValueOnce(new Error('relayer busy'));
        await render(false);

        await toggle('enable');

        expect(autoRedeemEnabled()).toBe(true);
        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
        const [title, options] = mocks.enqueueSuccessMessage.mock.calls[0];
        expect(text(title)).toBe('Auto Redeem enabled.');
        expect(text(options.description)).toBe(
            'Some pending positions could not be settled automatically. You can still claim or close them manually.',
        );
        expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ catchUp: 'failed' }));
    });

    it('disables without fetching or claiming positions', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        await render(true);

        await toggle('disable');

        expect(mocks.challenge).toHaveBeenCalledWith('disable');
        expect(mocks.submit).toHaveBeenCalledWith('disable', {
            original_message: challengeFor('disable'),
            signature_message: SIGNATURE,
        });
        expect(mocks.getPositions).not.toHaveBeenCalled();
        expect(mocks.batchClaim).not.toHaveBeenCalled();
        expect(autoRedeemEnabled()).toBe(false);
        for (const mock of Object.values(refetched)) expect(mock).not.toHaveBeenCalled();
        expect(mocks.bridgeRequest).not.toHaveBeenCalled();

        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(text(mocks.enqueueSuccessMessage.mock.calls[0][0])).toBe('Auto Redeem disabled.');
        expect(onSuccess).toHaveBeenCalledWith({
            response: { hash: '0xhash', status: 'success', error_message: null },
            catchUp: 'none',
        });
    });

    it('keeps the flag and reports the backend error when the submission fails', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        mocks.submit.mockRejectedValueOnce(new Error('24-hour auto redeem update limit reached'));
        await render(false);

        await toggle('enable');

        expect(mocks.getPositions).not.toHaveBeenCalled();
        expect(mocks.batchClaim).not.toHaveBeenCalled();
        expect(autoRedeemEnabled()).toBe(false);
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(onSuccess).not.toHaveBeenCalled();
        expect(mocks.enqueueErrorMessage).toHaveBeenCalledTimes(1);
        const [title, options] = mocks.enqueueErrorMessage.mock.calls[0];
        expect(text(title)).toBe('Failed to enable Auto Redeem');
        expect(options).toEqual({ description: '24-hour auto redeem update limit reached' });
        expect(store.get(showEmbeddedWalletUIAtom)).toBe(true);
    });

    it('does not submit when the signature is rejected', async () => {
        mocks.signMessage.mockRejectedValueOnce(new Error('User rejected the request.'));
        await render(false);

        await toggle('enable');

        expect(mocks.submit).not.toHaveBeenCalled();
        expect(mocks.getPositions).not.toHaveBeenCalled();
        expect(mocks.batchClaim).not.toHaveBeenCalled();
        expect(autoRedeemEnabled()).toBe(false);
        expect(mocks.enqueueErrorMessage.mock.calls[0][1]).toEqual({ description: 'User rejected the request.' });
        expect(store.get(showEmbeddedWalletUIAtom)).toBe(true);
    });
});
