import {
    decodePerpsIntent,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsFavoriteChanged,
    type PerpsMutationOperation,
    type PerpsMutationStatus,
    type PerpsOrderNotificationResult,
    type PerpsOrderOutcome,
} from '@dimensiondev/iframe-bridge';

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
    } = {},
) {
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: 'PERPS_MUTATION_SETTLED',
        data: { type: 'PERPS_MUTATION_SETTLED', operation, status, ...details },
    });
}

export async function publishCurrentPerpsMutation(
    status: PerpsMutationStatus,
    details: {
        message?: string;
        orderOutcome?: PerpsOrderOutcome;
        address?: string;
        orderNotifications?: PerpsOrderNotificationResult[];
    } = {},
) {
    const decoded = decodePerpsIntent(globalThis.location?.search || '');
    if (!decoded.ok || decoded.value.kind === 'account') return;
    const intent = decoded.value;
    await publishPerpsMutation(intent.kind as PerpsMutationOperation, status, {
        ...('coin' in intent ? { coin: intent.coin } : {}),
        ...('positionId' in intent ? { positionId: intent.positionId } : {}),
        ...('orderId' in intent ? { orderId: intent.orderId } : {}),
        ...details,
    });
}
