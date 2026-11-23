export type PerpsOrderDirection = 'buy' | 'sell';
export type PerpsOrderType = 'market' | 'limit';
export type PerpsOrderEditField = 'size' | 'price';

export type PerpsIntent =
    | { kind: 'account' | 'deposit' | 'withdraw' }
    | {
          kind: 'place-order';
          coin: string;
          direction: PerpsOrderDirection;
          orderType?: PerpsOrderType;
          limitPrice?: string;
          requestId?: string;
          favorite?: boolean;
      }
    | {
          kind: 'add-margin' | 'market-close' | 'limit-close';
          coin: string;
          positionId: string;
      }
    | {
          kind: 'edit-tpsl';
          coin: string;
          positionId: string;
          /** Prefilled take-profit trigger price, e.g. from dragging the chart line. */
          tpPrice?: string;
          /** Prefilled stop-loss trigger price, e.g. from dragging the chart line. */
          slPrice?: string;
      }
    | { kind: 'cancel-order'; coin: string; orderId: string }
    | { kind: 'modify-order'; coin: string; orderId: string; field: PerpsOrderEditField; value: string }
    | { kind: 'cancel-all' | 'close-all'; coin?: string };

export type PerpsModifyOrderIntent = Extract<PerpsIntent, { kind: 'modify-order' }>;

export type PerpsMutationOperation = Exclude<PerpsIntent['kind'], 'account'>;
export type PerpsMutationStatus = 'success' | 'failed' | 'cancelled';
export type PerpsOrderOutcome = 'filled' | 'resting';

export interface PerpsOrderNotificationResult {
    orderId: number;
    status: 'open' | 'filled' | 'canceled';
    childOrderIds?: number[];
    coin?: string;
    side?: 'B' | 'A';
    amount?: string;
    total?: string;
    averagePrice?: string;
}

export interface PerpsMutationStarted {
    type: 'PERPS_MUTATION_STARTED';
    requestId: string;
    address: string;
    operation: PerpsMutationOperation;
    coins: string[];
    orderIds?: number[];
}

export interface PerpsMutationSettled {
    type: 'PERPS_MUTATION_SETTLED';
    operation: PerpsMutationOperation;
    status: PerpsMutationStatus;
    coin?: string;
    positionId?: string;
    orderId?: string;
    message?: string;
    partial?: boolean;
    orderOutcome?: PerpsOrderOutcome;
    address?: string;
    orderNotifications?: PerpsOrderNotificationResult[];
    keepWalletOpen?: boolean;
    /** The wallet reports the outcome itself (a Transfer leg): refresh data, but keep the wallet open and post no toast. */
    silent?: boolean;
    requestId?: string;
    failedCount?: number;
    /** A filled place-order that opened or added to a position, rather than reducing one. */
    opensPosition?: boolean;
}

export interface PerpsFavoriteChanged {
    type: 'PERPS_FAVORITE_CHANGED';
    name: string;
    favorite: boolean;
}

/**
 * The host tells the wallet which market its perps page shows. Not a navigation: only an open
 * order form acts on it, by moving to that market, so a deposit or any other wallet page the
 * user is on is left alone.
 */
export interface PerpsPageMarketChanged {
    type: 'PERPS_PAGE_MARKET_CHANGED';
    /** The page's market in the form the order intent uses, e.g. `BTC-USDC`. */
    coin: string;
    /** Whether the market is pinned, when the host already knows. */
    favorite?: boolean;
}

export interface PerpsDecodeError {
    code: 'invalid-intent' | 'invalid-result';
    message: string;
    recoverable: true;
}

export type PerpsDecodeResult<T> = { ok: true; value: T } | { ok: false; error: PerpsDecodeError };

const positionActions = new Set<PerpsIntent['kind']>(['add-margin', 'edit-tpsl', 'market-close', 'limit-close']);

function isValidPrefilledPrice(value: string | null) {
    return value === null || (Number.isFinite(Number(value)) && Number(value) > 0);
}

const operations = new Set<PerpsMutationOperation>([
    'place-order',
    'add-margin',
    'edit-tpsl',
    'market-close',
    'limit-close',
    'cancel-order',
    'modify-order',
    'cancel-all',
    'close-all',
    'deposit',
    'withdraw',
]);

function failure(code: PerpsDecodeError['code'], message: string): PerpsDecodeResult<never> {
    return { ok: false, error: { code, message, recoverable: true } };
}

export function encodePerpsIntent(intent: PerpsIntent): string {
    const params = new URLSearchParams({ kind: intent.kind });
    if ('coin' in intent && intent.coin) params.set('coin', intent.coin);
    if ('direction' in intent) params.set('direction', intent.direction);
    if ('orderType' in intent && intent.orderType) params.set('orderType', intent.orderType);
    if ('limitPrice' in intent && intent.limitPrice) params.set('limitPrice', intent.limitPrice);
    if ('requestId' in intent && intent.requestId) params.set('requestId', intent.requestId);
    if ('favorite' in intent && intent.favorite !== undefined) params.set('favorite', String(intent.favorite));
    if ('positionId' in intent) params.set('positionId', intent.positionId);
    if ('tpPrice' in intent && intent.tpPrice) params.set('tpPrice', intent.tpPrice);
    if ('slPrice' in intent && intent.slPrice) params.set('slPrice', intent.slPrice);
    if ('orderId' in intent) params.set('orderId', intent.orderId);
    if ('field' in intent) params.set('field', intent.field);
    if ('value' in intent) params.set('value', intent.value);
    return params.toString();
}

export function decodePerpsIntent(value: string | URLSearchParams): PerpsDecodeResult<PerpsIntent> {
    const params =
        typeof value === 'string' ? new URLSearchParams(value.startsWith('?') ? value.slice(1) : value) : value;
    const kind = params.get('kind');
    if (kind === 'account' || kind === 'deposit' || kind === 'withdraw') return { ok: true, value: { kind } };

    const coin = params.get('coin') || '';
    if (kind === 'place-order') {
        const direction = params.get('direction');
        const orderType = params.get('orderType');
        const limitPrice = params.get('limitPrice');
        const requestId = params.get('requestId');
        const favorite = params.get('favorite');
        if (!coin || (direction !== 'buy' && direction !== 'sell')) {
            return failure('invalid-intent', 'Order intents require a coin and direction.');
        }
        if (orderType && orderType !== 'market' && orderType !== 'limit') {
            return failure('invalid-intent', 'The order type is not supported.');
        }
        if (limitPrice !== null && (!Number.isFinite(Number(limitPrice)) || Number(limitPrice) <= 0)) {
            return failure('invalid-intent', 'The limit price is invalid.');
        }
        if (limitPrice !== null && orderType !== 'limit') {
            return failure('invalid-intent', 'A limit price requires a limit order.');
        }
        if (favorite && favorite !== 'true' && favorite !== 'false') {
            return failure('invalid-intent', 'The favorite state is invalid.');
        }
        return {
            ok: true,
            value: {
                kind,
                coin,
                direction,
                ...(orderType ? { orderType: orderType as PerpsOrderType } : {}),
                ...(limitPrice ? { limitPrice } : {}),
                ...(requestId ? { requestId } : {}),
                ...(favorite ? { favorite: favorite === 'true' } : {}),
            },
        };
    }

    if (kind && positionActions.has(kind as PerpsIntent['kind'])) {
        const positionId = params.get('positionId') || '';
        if (!coin || !positionId) return failure('invalid-intent', 'Position actions require a stable target.');
        if (kind === 'edit-tpsl') {
            const tpPrice = params.get('tpPrice');
            const slPrice = params.get('slPrice');
            if (!isValidPrefilledPrice(tpPrice) || !isValidPrefilledPrice(slPrice)) {
                return failure('invalid-intent', 'The TP/SL price is invalid.');
            }
            return {
                ok: true,
                value: {
                    kind,
                    coin,
                    positionId,
                    ...(tpPrice ? { tpPrice } : {}),
                    ...(slPrice ? { slPrice } : {}),
                },
            };
        }
        return { ok: true, value: { kind: kind as 'add-margin', coin, positionId } };
    }

    if (kind === 'cancel-order' || kind === 'modify-order') {
        const orderId = params.get('orderId') || '';
        if (!coin || !orderId) return failure('invalid-intent', 'Order actions require a stable target.');
        if (kind === 'modify-order') {
            const field = params.get('field');
            const value = params.get('value') || '';
            if ((field !== 'size' && field !== 'price') || !value) {
                return failure('invalid-intent', 'Modify order actions require a field and value.');
            }
            return { ok: true, value: { kind, coin, orderId, field, value } };
        }
        return { ok: true, value: { kind, coin, orderId } };
    }

    if (kind === 'cancel-all' || kind === 'close-all') {
        return { ok: true, value: { kind, ...(coin ? { coin } : {}) } };
    }

    return failure('invalid-intent', 'The Perpetuals destination is not supported.');
}

export function decodePerpsMutationSettled(value: unknown): PerpsDecodeResult<PerpsMutationSettled> {
    if (!value || typeof value !== 'object') return failure('invalid-result', 'The mutation result is invalid.');
    const candidate = value as Partial<PerpsMutationSettled>;
    if (
        candidate.type !== 'PERPS_MUTATION_SETTLED' ||
        !candidate.operation ||
        !operations.has(candidate.operation) ||
        !candidate.status ||
        !['success', 'failed', 'cancelled'].includes(candidate.status) ||
        (candidate.partial !== undefined && typeof candidate.partial !== 'boolean') ||
        (candidate.address !== undefined &&
            (typeof candidate.address !== 'string' || !/^0x[\da-f]{40}$/i.test(candidate.address))) ||
        (candidate.keepWalletOpen !== undefined && typeof candidate.keepWalletOpen !== 'boolean') ||
        (candidate.silent !== undefined && typeof candidate.silent !== 'boolean') ||
        (candidate.requestId !== undefined && typeof candidate.requestId !== 'string') ||
        (candidate.opensPosition !== undefined && typeof candidate.opensPosition !== 'boolean') ||
        (candidate.failedCount !== undefined &&
            (!Number.isSafeInteger(candidate.failedCount) || candidate.failedCount < 0)) ||
        (candidate.orderNotifications !== undefined &&
            (!Array.isArray(candidate.orderNotifications) ||
                !candidate.orderNotifications.every(
                    (result) =>
                        result &&
                        Number.isSafeInteger(result.orderId) &&
                        result.orderId >= 0 &&
                        ['open', 'filled', 'canceled'].includes(result.status) &&
                        (result.childOrderIds === undefined ||
                            (result.status === 'canceled' &&
                                Array.isArray(result.childOrderIds) &&
                                result.childOrderIds.every((oid) => Number.isSafeInteger(oid) && oid >= 0))) &&
                        (result.coin === undefined || (typeof result.coin === 'string' && result.coin.length > 0)) &&
                        (result.side === undefined || result.side === 'B' || result.side === 'A') &&
                        [result.amount, result.total, result.averagePrice].every(
                            (value) =>
                                value === undefined ||
                                (typeof value === 'string' && Number.isFinite(Number(value)) && Number(value) > 0),
                        ),
                ))) ||
        (candidate.orderOutcome !== undefined &&
            (candidate.operation !== 'place-order' ||
                candidate.status !== 'success' ||
                !['filled', 'resting'].includes(candidate.orderOutcome)))
    ) {
        return failure('invalid-result', 'The mutation result is invalid.');
    }
    return { ok: true, value: candidate as PerpsMutationSettled };
}

export function decodePerpsMutationStarted(value: unknown): PerpsDecodeResult<PerpsMutationStarted> {
    if (!value || typeof value !== 'object') return failure('invalid-result', 'The operation is invalid.');
    const candidate = value as Partial<PerpsMutationStarted>;
    if (
        candidate.type !== 'PERPS_MUTATION_STARTED' ||
        typeof candidate.requestId !== 'string' ||
        !candidate.requestId ||
        typeof candidate.address !== 'string' ||
        !/^0x[\da-f]{40}$/i.test(candidate.address) ||
        !operations.has(candidate.operation as PerpsMutationOperation) ||
        !Array.isArray(candidate.coins) ||
        !candidate.coins.length ||
        !candidate.coins.every((coin) => typeof coin === 'string' && coin.length > 0) ||
        (candidate.orderIds !== undefined &&
            (!Array.isArray(candidate.orderIds) ||
                !candidate.orderIds.every((oid) => Number.isSafeInteger(oid) && oid >= 0)))
    )
        return failure('invalid-result', 'The operation is invalid.');
    return { ok: true, value: candidate as PerpsMutationStarted };
}

export function decodePerpsPageMarketChanged(value: unknown): PerpsDecodeResult<PerpsPageMarketChanged> {
    if (!value || typeof value !== 'object') return failure('invalid-result', 'The page market is invalid.');
    const candidate = value as Partial<PerpsPageMarketChanged>;
    if (
        candidate.type !== 'PERPS_PAGE_MARKET_CHANGED' ||
        !candidate.coin ||
        typeof candidate.coin !== 'string' ||
        (candidate.favorite !== undefined && typeof candidate.favorite !== 'boolean')
    ) {
        return failure('invalid-result', 'The page market is invalid.');
    }
    return { ok: true, value: candidate as PerpsPageMarketChanged };
}

export function decodePerpsFavoriteChanged(value: unknown): PerpsDecodeResult<PerpsFavoriteChanged> {
    if (!value || typeof value !== 'object') return failure('invalid-result', 'The favorite result is invalid.');
    const candidate = value as Partial<PerpsFavoriteChanged>;
    if (
        candidate.type !== 'PERPS_FAVORITE_CHANGED' ||
        !candidate.name ||
        typeof candidate.name !== 'string' ||
        typeof candidate.favorite !== 'boolean'
    ) {
        return failure('invalid-result', 'The favorite result is invalid.');
    }
    return { ok: true, value: candidate as PerpsFavoriteChanged };
}

interface PerpsWalletPathOptions {
    openId?: string;
    accountOpenTracked?: boolean;
}

export function toPerpsWalletPath(intent: PerpsIntent, options: PerpsWalletPathOptions = {}): string {
    const { accountOpenTracked, openId } = options;
    const params = new URLSearchParams(encodePerpsIntent(intent));
    if (openId) params.set('openId', openId);
    const encoded = params.toString();
    const openParams = new URLSearchParams();
    if (openId) openParams.set('openId', openId);
    if (accountOpenTracked) openParams.set('accountOpenTracked', 'true');
    const openQuery = openParams.size ? `?${openParams.toString()}` : '';
    switch (intent.kind) {
        case 'account':
            return `/perps${openQuery}`;
        case 'deposit':
            return `/perps/deposit${openQuery}`;
        case 'withdraw':
            return `/perps/withdraw${openQuery}`;
        default:
            return `/perps?${encoded}`;
    }
}
