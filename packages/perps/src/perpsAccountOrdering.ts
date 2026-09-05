interface TimestampedOrder {
    timestamp: number;
}

interface PositionItem {
    position: {
        coin: string;
    };
}

interface FillActivity {
    coin: string;
    time: number;
}

export function sortPerpsOrdersNewestFirst<T extends TimestampedOrder>(orders: readonly T[]) {
    return [...orders].sort((first, second) => second.timestamp - first.timestamp);
}

export function sortPerpsPositionsNewestFirst<T extends PositionItem>(
    positions: readonly T[],
    fills: readonly FillActivity[],
) {
    const latestFillTimeByCoin = new Map<string, number>();
    for (const fill of fills) {
        const latestTime = latestFillTimeByCoin.get(fill.coin);
        if (latestTime === undefined || fill.time > latestTime) latestFillTimeByCoin.set(fill.coin, fill.time);
    }

    return [...positions].sort((first, second) => {
        const firstTime = latestFillTimeByCoin.get(first.position.coin);
        const secondTime = latestFillTimeByCoin.get(second.position.coin);
        if (firstTime === undefined) return secondTime === undefined ? 0 : 1;
        if (secondTime === undefined) return -1;
        return secondTime - firstTime;
    });
}
