// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePerpsMutationSubscriber } from '#/components/Perps/usePerpsMutationSubscriber.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const mocks = vi.hoisted(() => ({
    enqueueSuccessMessage: vi.fn(),
}));

vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
}));

describe('usePerpsMutationSubscriber', () => {
    let queryClient: QueryClient;

    beforeEach(() => {
        vi.clearAllMocks();
        queryClient = new QueryClient();
        useGlobalState.getState().updateFireflyWalletIsOpen(true);
    });

    function wrapper({ children }: PropsWithChildren) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    }

    it.each([
        ['filled', 'filled'],
        ['resting', 'resting'],
    ] as const)('forwards a %s order outcome and closes the wallet', (_label, orderOutcome) => {
        const onOrderOutcome = vi.fn();
        renderHook(() => usePerpsMutationSubscriber(undefined, onOrderOutcome), { wrapper });

        act(() => {
            useGlobalState.getState().publishWalletEvent('PERPS_MUTATION_SETTLED', {
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'place-order',
                status: 'success',
                orderOutcome,
            });
        });

        expect(onOrderOutcome).toHaveBeenCalledWith(orderOutcome);
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
        expect(mocks.enqueueSuccessMessage).toHaveBeenCalledWith('Order submitted.');
    });

    it('keeps failed orders in the wallet without changing account tabs', () => {
        const onOrderOutcome = vi.fn();
        renderHook(() => usePerpsMutationSubscriber(undefined, onOrderOutcome), { wrapper });

        act(() => {
            useGlobalState.getState().publishWalletEvent('PERPS_MUTATION_SETTLED', {
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'place-order',
                status: 'failed',
            });
        });

        expect(onOrderOutcome).not.toHaveBeenCalled();
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
    });
});
