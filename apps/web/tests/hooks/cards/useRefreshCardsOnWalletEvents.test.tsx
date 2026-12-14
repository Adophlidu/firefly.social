/// @vitest-environment jsdom
import { CARDS_WALLET_CHANGED_EVENT } from '@dimensiondev/iframe-bridge';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { useRefreshCardsOnWalletEvents } from '#/hooks/cards/useRefreshCardsOnWalletEvents.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

// The hook is a no-op while the Cards feature is off; the flag is read at module load.
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: { cards: true } }));

let queryClient: QueryClient;

function setup() {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useRefreshCardsOnWalletEvents(), { wrapper });
}

function invalidatedKeys(spy: { mock: { calls: unknown[][] } }) {
    return spy.mock.calls.map(([filters]) => (filters as { queryKey: unknown[] }).queryKey.at(-1));
}

beforeEach(() => {
    queryClient = new QueryClient();
});

afterEach(cleanup);

describe('useRefreshCardsOnWalletEvents', () => {
    test('invalidates the account, funding, cards, offers and activities on a Cards wallet event', () => {
        const spy = vi.spyOn(queryClient, 'invalidateQueries');
        setup();

        act(() => useGlobalState.getState().publishWalletEvent(CARDS_WALLET_CHANGED_EVENT, { action: 'deposit' }));

        expect(invalidatedKeys(spy)).toEqual(['account', 'funding', 'my-cards', 'offers', 'activities']);
        expect(spy.mock.calls[0]?.[0]).toEqual({ queryKey: [...CARDS_QUERY_KEYS.all, 'account'] });
        expect(spy.mock.calls[1]?.[0]).toEqual({ queryKey: [...CARDS_QUERY_KEYS.all, 'funding'] });
    });

    test('refreshes after a wallet send, but not after other telemetry', () => {
        const spy = vi.spyOn(queryClient, 'invalidateQueries');
        setup();

        act(() =>
            useGlobalState
                .getState()
                .publishWalletEvent('wallet-telemetry', { event: EventId.FIREFLY_WALLET_SWAP_CLICK }),
        );
        expect(spy).not.toHaveBeenCalled();

        act(() =>
            useGlobalState
                .getState()
                .publishWalletEvent('wallet-telemetry', { event: EventId.FIREFLY_WALLET_SEND_SUCCESS }),
        );
        expect(spy).toHaveBeenCalledTimes(5);
    });

    test('unsubscribes on unmount', () => {
        const spy = vi.spyOn(queryClient, 'invalidateQueries');
        const { unmount } = setup();
        unmount();

        act(() => useGlobalState.getState().publishWalletEvent(CARDS_WALLET_CHANGED_EVENT));

        expect(spy).not.toHaveBeenCalled();
    });
});
