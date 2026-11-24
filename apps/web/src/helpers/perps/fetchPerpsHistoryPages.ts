// Hyperliquid's history endpoints return at most this many rows per call, oldest first.
const PAGE_SIZE = 500;

/**
 * Reads a time-ranged Hyperliquid history (`userFunding`, `userNonFundingLedgerUpdates`) from
 * `startTime` to now. Each call returns the oldest rows of the range, so the next page starts
 * after the last row; `maxPages` bounds the work for very active accounts. Returns the rows
 * oldest first and whether the range was read to the end.
 */
export async function fetchPerpsHistoryPages<T extends { time: number }>(
    fetchPage: (startTime: number) => Promise<T[]>,
    startTime: number,
    maxPages: number,
): Promise<{ rows: T[]; complete: boolean }> {
    const rows: T[] = [];
    let cursor = startTime;
    for (let page = 0; page < maxPages; page += 1) {
        const batch = await fetchPage(cursor);
        rows.push(...batch);
        if (batch.length < PAGE_SIZE) return { rows, complete: true };
        cursor = batch[batch.length - 1].time + 1;
    }

    return { rows, complete: false };
}
