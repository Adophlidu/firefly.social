interface PriceHistorySeries {
    id: string;
    history: Array<{ time: number; price: number }>;
}

export function alignPriceHistories(series: PriceHistorySeries[]) {
    const byTime = new Map<number, Record<string, number>>();
    for (const { id, history } of series) {
        for (const { time, price } of history) {
            if (!Number.isFinite(time) || !Number.isFinite(price)) continue;

            let point = byTime.get(time);
            if (!point) {
                point = { time };
                byTime.set(time, point);
            }
            point[id] = price;
        }
    }

    let previous: Record<string, number> = {};
    return [...byTime.values()]
        .sort((a, b) => a.time - b.time)
        .map((point) => {
            // Carry the last known price through gaps and to the common right edge.
            // Leave a market absent until its first observation; never copy future prices back.
            previous = { ...previous, ...point };
            return previous;
        });
}
