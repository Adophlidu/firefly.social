import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';

type OpenOrder = FrontendOpenOrdersResponse[number];

export function getPerpsChildOrderIds(children: unknown[]): number[] {
    return children.flatMap((value): number[] => {
        if (typeof value === 'number') return [value];
        if (!value || typeof value !== 'object') return [];
        if ('order' in value) return getPerpsChildOrderIds([value.order]);
        return [
            ...('oid' in value && typeof value.oid === 'number' ? [value.oid] : []),
            ...('children' in value && Array.isArray(value.children) ? getPerpsChildOrderIds(value.children) : []),
        ];
    });
}

export function getTopLevelOpenOrders(orders: FrontendOpenOrdersResponse): OpenOrder[] {
    const childOrderIds = new Set(orders.flatMap((order) => getPerpsChildOrderIds(order.children)));
    return orders.filter((order) => !childOrderIds.has(order.oid));
}
