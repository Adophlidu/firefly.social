// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setPerpsNotificationsActive } from '#/components/Perps/perpsNotificationSession.js';
import { usePerpsMutationSubscriber } from '#/components/Perps/usePerpsMutationSubscriber.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const mocks = vi.hoisted(() => ({
    enqueueSuccessMessage: vi.fn(),
}));

vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
}));

describe('usePerpsMutationSubscriber', () => {
    afterEach(cleanup);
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
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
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

    it('leaves cancellation notifications to the active account stream while still closing the wallet', () => {
        const address = '0x1111111111111111111111111111111111111111';
        setPerpsNotificationsActive(address, true);
        try {
            renderHook(() => usePerpsMutationSubscriber(address), { wrapper });
            act(() => {
                useGlobalState.getState().publishWalletEvent('PERPS_MUTATION_SETTLED', {
                    type: 'PERPS_MUTATION_SETTLED',
                    operation: 'cancel-order',
                    status: 'success',
                    orderId: '1',
                });
            });
            expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
            expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
        } finally {
            setPerpsNotificationsActive(address, false);
        }
    });

    it('leaves cancellation feedback to the global listener even when the stream is unavailable', () => {
        renderHook(() => usePerpsMutationSubscriber(), { wrapper });
        act(() => {
            useGlobalState.getState().publishWalletEvent('PERPS_MUTATION_SETTLED', {
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'cancel-order',
                status: 'success',
                orderId: '1',
            });
        });
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
    });
});
