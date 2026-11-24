/// @vitest-environment jsdom

import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPositionsQueryKeys } from '#/helpers/polymarketPositionsCache.js';
import { useAutoRedeem } from '#/hooks/useAutoRedeem.js';
import type { PolymarketAccountData } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { store } from '#/store/index.js';

const mocks = vi.hoisted(() => ({
    challenge: vi.fn(),
    submit: vi.fn(),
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
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let root: Root;
let queryClient: QueryClient;
let account: PolymarketAccountData;
let latest: ReturnType<typeof useAutoRedeem> | undefined;
let onSuccess: ReturnType<typeof vi.fn<() => void>>;
const refetched = {
    account: vi.fn(),
    current: vi.fn(),
    closed: vi.fn(),
    proceeds: vi.fn(),
    withdrawable: vi.fn(),
    userValue: vi.fn(),
};

function Harness() {
    // The Predictions home keeps the claimable-proceeds query active, like the claim section it renders.
    useQuery({ queryKey: PROCEEDS_KEY });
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
    seed(['polymarket-withdrawable-amount', PROXY], refetched.withdrawable);
    seed(['polymarket-user-value', PROXY], refetched.userValue);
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
        for (const mock of [...Object.values(mocks), ...Object.values(refetched)]) mock.mockReset();
        mocks.bridgeRequest.mockResolvedValue(undefined);
        mocks.challenge.mockImplementation(async (action: Action) => ({
            message: challengeFor(action),
            expires_at: 1,
        }));
        mocks.submit.mockResolvedValue({ hash: '0xhash', status: 'success', error_message: null });
    });

    afterEach(() => {
        act(() => root.unmount());
        latest = undefined;
    });

    it('enables through challenge, signature and submission, then updates the cached flag and refreshes the positions', async () => {
        const embeddedWalletUIWhileSigning: boolean[] = [];
        mocks.signMessage.mockImplementation(async () => {
            embeddedWalletUIWhileSigning.push(store.get(showEmbeddedWalletUIAtom));
            return SIGNATURE;
        });
        await render(false);

        await toggle('enable');

        expect(mocks.challenge).toHaveBeenCalledWith('enable');
        expect(mocks.signMessage).toHaveBeenCalledWith(challengeFor('enable'), account.address);
        expect(mocks.submit).toHaveBeenCalledWith('enable', {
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
        expect(refetched.withdrawable).toHaveBeenCalledTimes(1);
        expect(refetched.userValue).toHaveBeenCalledTimes(1);
        expect(mocks.bridgeRequest).toHaveBeenCalledWith(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
            type: 'position-operation',
            data: { action: 'settle-markets', address: PROXY },
        });

        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(text(mocks.enqueueSuccessMessage.mock.calls[0][0])).toBe(
            '🎉 Auto Redeem enabled. All pending positions settled.',
        );
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it('disables without the position refresh', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        await render(true);

        await toggle('disable');

        expect(mocks.challenge).toHaveBeenCalledWith('disable');
        expect(mocks.submit).toHaveBeenCalledWith('disable', {
            original_message: challengeFor('disable'),
            signature_message: SIGNATURE,
        });
        expect(autoRedeemEnabled()).toBe(false);
        for (const mock of Object.values(refetched)) expect(mock).not.toHaveBeenCalled();
        expect(mocks.bridgeRequest).not.toHaveBeenCalled();

        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(text(mocks.enqueueSuccessMessage.mock.calls[0][0])).toBe('Auto Redeem disabled.');
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it('keeps the flag and reports the backend error when the submission fails', async () => {
        mocks.signMessage.mockResolvedValue(SIGNATURE);
        mocks.submit.mockRejectedValueOnce(new Error('24-hour auto redeem update limit reached'));
        await render(false);

        await toggle('enable');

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
        expect(autoRedeemEnabled()).toBe(false);
        expect(mocks.enqueueErrorMessage.mock.calls[0][1]).toEqual({ description: 'User rejected the request.' });
        expect(store.get(showEmbeddedWalletUIAtom)).toBe(true);
    });
});
