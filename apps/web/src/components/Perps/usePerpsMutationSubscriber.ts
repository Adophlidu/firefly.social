'use client';

import type { PerpsOrderOutcome } from '@dimensiondev/iframe-bridge';
import { decodePerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { type PerpsAddress, perpsQueryKeys } from '@dimensiondev/perps-react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getPerpsMutationSuccessMessage } from '@/components/Perps/getPerpsMutationSuccessMessage.js';
import {
    perpsAccountQueryKeyPrefix,
    perpsAggregatedFillsQueryKey,
    perpsOpenOrdersQueryKeyPrefix,
} from '@/components/Perps/perpsAccountSubscriptions.js';
import { resolvePerpsMutationReconciliation } from '@/components/Perps/resolvePerpsMutationReconciliation.js';
import { enqueueSuccessMessage } from '@/helpers/enqueueMessage.js';
import { useGlobalState } from '@/store/useGlobalStore.js';

export function usePerpsMutationSubscriber(
    address?: PerpsAddress,
    onOrderOutcome?: (outcome: PerpsOrderOutcome) => void,
) {
    const queryClient = useQueryClient();
    const subscribeToWalletEvents = useGlobalState.use.subscribeToWalletEvents();
    const updateFireflyWalletIsOpen = useGlobalState.use.updateFireflyWalletIsOpen();

    useEffect(() => {
        const unsubscribe = subscribeToWalletEvents('PERPS_MUTATION_SETTLED', (data) => {
            const decoded = decodePerpsMutationSettled(data);
            if (!decoded.ok) return;
            const reconciliation = resolvePerpsMutationReconciliation(decoded.value);
            const scopes = new Set(reconciliation.invalidate);
            if (address && (scopes.has('account') || scopes.has('positions'))) {
                void queryClient.invalidateQueries({
                    queryKey: perpsAccountQueryKeyPrefix(address),
                    refetchType: 'none',
                });
            }
            if (address && scopes.has('account')) {
                void queryClient.invalidateQueries({
                    queryKey: perpsQueryKeys.spotAccount(address),
                    refetchType: 'none',
                });
            }
            if (address && scopes.has('open-orders')) {
                void queryClient.invalidateQueries({
                    queryKey: perpsOpenOrdersQueryKeyPrefix(address),
                    refetchType: 'none',
                });
            }
            if (address && scopes.has('fills')) {
                void queryClient.invalidateQueries({
                    queryKey: perpsAggregatedFillsQueryKey(address),
                    refetchType: 'none',
                });
            }

            const successMessage = getPerpsMutationSuccessMessage(decoded.value);
            if (!successMessage) return;
            if (decoded.value.operation === 'place-order' && decoded.value.orderOutcome) {
                onOrderOutcome?.(decoded.value.orderOutcome);
            }
            updateFireflyWalletIsOpen(false);
            enqueueSuccessMessage(successMessage);
        });
        return unsubscribe;
    }, [address, onOrderOutcome, queryClient, subscribeToWalletEvents, updateFireflyWalletIsOpen]);
}
