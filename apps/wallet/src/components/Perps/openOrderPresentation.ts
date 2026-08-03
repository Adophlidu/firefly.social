import type { FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import BigNumber from 'bignumber.js';

type OpenOrder = FrontendOpenOrdersResponse[number];

export function isClosePositionOpenOrder(order: Pick<OpenOrder, 'isPositionTpsl' | 'sz'>) {
    const size = new BigNumber(order.sz);
    return order.isPositionTpsl && size.isFinite() && size.isZero();
}
