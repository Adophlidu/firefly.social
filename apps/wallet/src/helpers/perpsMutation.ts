import {
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsFavoriteChanged,
    type PerpsMutationOperation,
    type PerpsMutationStarted,
    type PerpsMutationStatus,
    type PerpsOrderNotificationResult,
    type PerpsOrderOutcome,
} from '@dimensiondev/iframe-bridge';

export function publishPerpsMutationStarted(operation: Omit<PerpsMutationStarted, 'type'>) {
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: 'PERPS_MUTATION_STARTED',
        data: { type: 'PERPS_MUTATION_STARTED', ...operation },
    });
}

export function publishPerpsFavoriteChanged(name: string, favorite: boolean) {
    const data = {
        type: 'PERPS_FAVORITE_CHANGED',
        name,
        favorite,
    } satisfies PerpsFavoriteChanged;
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: data.type,
        data,
    });
}

export function publishPerpsMutation(
    operation: PerpsMutationOperation,
    status: PerpsMutationStatus,
    details: {
        coin?: string;
        positionId?: string;
        orderId?: string;
        message?: string;
        partial?: boolean;
        orderOutcome?: PerpsOrderOutcome;
        address?: string;
        orderNotifications?: PerpsOrderNotificationResult[];
        keepWalletOpen?: boolean;
        silent?: boolean;
        requestId?: string;
        failedCount?: number;
        opensPosition?: boolean;
    } = {},
) {
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: 'PERPS_MUTATION_SETTLED',
        data: { type: 'PERPS_MUTATION_SETTLED', operation, status, ...details },
    });
}
