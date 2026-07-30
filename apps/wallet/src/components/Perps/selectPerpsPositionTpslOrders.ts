import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';

type OpenOrder = FrontendOpenOrdersResponse[number];

interface Options {
    coin: string;
    orders: OpenOrder[];
}

export function selectPerpsPositionTpslOrders({ coin, orders }: Options) {
    const positionOrders = orders.filter((order) => order.coin === coin && order.isPositionTpsl);
    return {
        tp: positionOrders.find((order) => order.orderType.startsWith('Take Profit')),
        sl: positionOrders.find((order) => order.orderType.startsWith('Stop')),
    };
}
