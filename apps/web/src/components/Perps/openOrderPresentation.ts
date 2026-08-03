import BigNumber from 'bignumber.js';

export interface OpenOrderPresentationInput {
    oid?: number;
    side: 'A' | 'B';
    limitPx: string;
    sz: string;
    origSz: string;
    triggerPx: string;
    children?: unknown[];
    isPositionTpsl?: boolean;
    reduceOnly: boolean;
    orderType: 'Market' | 'Limit' | 'Stop Market' | 'Stop Limit' | 'Take Profit Market' | 'Take Profit Limit';
}

export interface OpenOrderTpslChild {
    oid?: number;
    side?: 'A' | 'B';
    limitPx?: string;
    sz?: string;
    origSz?: string;
    triggerPx: string;
    triggerCondition?: string;
    orderType: OpenOrderPresentationInput['orderType'];
}

function getStringProperty(value: object, property: string) {
    if (!(property in value)) return;
    const result = value[property as keyof typeof value];
    return typeof result === 'string' ? result : undefined;
}

function parseTpslChildOrder(value: unknown): OpenOrderTpslChild | undefined {
    if (!value || typeof value !== 'object') return;
    const candidate = 'order' in value && value.order && typeof value.order === 'object' ? value.order : value;
    if (!('orderType' in candidate) || !('triggerPx' in candidate)) return;
    if (typeof candidate.orderType !== 'string' || typeof candidate.triggerPx !== 'string') return;
    if (!candidate.orderType.startsWith('Take Profit') && !candidate.orderType.startsWith('Stop')) return;
    return {
        oid: 'oid' in candidate && typeof candidate.oid === 'number' ? candidate.oid : undefined,
        side: 'side' in candidate && (candidate.side === 'A' || candidate.side === 'B') ? candidate.side : undefined,
        limitPx: getStringProperty(candidate, 'limitPx'),
        sz: getStringProperty(candidate, 'sz'),
        origSz: getStringProperty(candidate, 'origSz'),
        triggerPx: candidate.triggerPx,
        triggerCondition: getStringProperty(candidate, 'triggerCondition'),
        orderType: candidate.orderType as OpenOrderTpslChild['orderType'],
    };
}

export function getOpenOrderTpslChildren(order: OpenOrderPresentationInput) {
    return (order.children ?? []).map(parseTpslChildOrder).filter((child) => child !== undefined);
}

export type OpenOrderDirection = 'long' | 'short' | 'close-long' | 'close-short';

export function getOpenOrderDirection(order: OpenOrderPresentationInput): OpenOrderDirection {
    if (!order.reduceOnly) return order.side === 'B' ? 'long' : 'short';
    return order.side === 'B' ? 'close-short' : 'close-long';
}

export function getOpenOrderPresentation(order: OpenOrderPresentationInput) {
    const isMarket = order.orderType.includes('Market');
    const originalSize = new BigNumber(order.origSz);
    const remainingSize = new BigNumber(order.sz);
    const isClosePosition = order.isPositionTpsl === true && remainingSize.isFinite() && remainingSize.isZero();
    const limitPrice = new BigNumber(order.limitPx);
    const displayOriginalSize = isClosePosition || !originalSize.isFinite() ? undefined : originalSize.toFixed();
    const value =
        isClosePosition || isMarket || !originalSize.isFinite() || !limitPrice.isFinite()
            ? undefined
            : originalSize.multipliedBy(limitPrice).toFixed();

    return {
        direction: getOpenOrderDirection(order),
        isClosePosition,
        canEditSize: !isClosePosition,
        originalSize: displayOriginalSize,
        value,
        price: isMarket ? undefined : order.limitPx,
    };
}
