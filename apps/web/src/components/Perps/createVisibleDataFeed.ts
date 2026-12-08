import type { Candle, IDataFeed } from '@dimensiondev/kline-core';

import { createVisibleDelivery } from '#/helpers/createVisibleDelivery.js';

/** Stops live bars from redrawing the chart while the page is hidden; every bar is caught up on return. */
export function createVisibleDataFeed(feed: IDataFeed): IDataFeed {
    return {
        getBars: (symbol, interval, range) => feed.getBars(symbol, interval, range),
        subscribeBars(symbol, interval, onBar) {
            // Keyed by bar time: bars that closed while hidden must not be lost to the latest one.
            const delivery = createVisibleDelivery<Candle>(onBar, (bar) => bar.time);
            const unsubscribe = feed.subscribeBars(symbol, interval, delivery.push);
            return () => {
                unsubscribe();
                delivery.dispose();
            };
        },
    };
}
