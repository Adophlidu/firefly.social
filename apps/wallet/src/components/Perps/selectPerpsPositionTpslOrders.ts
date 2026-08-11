import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';

type OpenOrder = FrontendOpenOrdersResponse[number];

interface Options {
    coin: string;
    orders: OpenOrder[];
}

interface PositionTpslOrders {
    tp: OpenOrder | undefined;
    sl: OpenOrder | undefined;
    hasAttachedTpslOrders: boolean;
}

function getPositionTpslKind(order: OpenOrder) {
    if (order.orderType.startsWith('Take Profit')) return 'tp';
    if (order.orderType.startsWith('Stop')) return 'sl';
    if (!order.orderType.startsWith('Trigger')) return;

    const triggerCondition = order.triggerCondition.toLowerCase();
    const isAbove = triggerCondition.includes('above');
    const isBelow = triggerCondition.includes('below');
    if (order.side === 'A') return isAbove ? 'tp' : isBelow ? 'sl' : undefined;
    return isBelow ? 'tp' : isAbove ? 'sl' : undefined;
}

export function selectPerpsPositionTpslOrders({ coin, orders }: Options): PositionTpslOrders {
    const coinOrders = orders.filter((order) => order.coin === coin);
    const positionOrders = coinOrders.filter((order) => order.isPositionTpsl);
    return {
        tp: positionOrders.find((order) => getPositionTpslKind(order) === 'tp'),
        sl: positionOrders.find((order) => getPositionTpslKind(order) === 'sl'),
        hasAttachedTpslOrders: coinOrders.some(
            (order) =>
                !order.isPositionTpsl &&
                order.isTrigger &&
                (order.orderType.startsWith('Take Profit') || order.orderType.startsWith('Stop')),
        ),
    };
}
