import { afterEach, expect, it, vi } from 'vitest';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getPriceHistory } from '#/providers/prediction/polymarket/getPriceHistory.js';

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: vi.fn() }));

const DAY = 86400;

function requestedQueries() {
    return vi.mocked(fetchJson).mock.calls.map(([url]) => Object.fromEntries(new URL(String(url)).searchParams));
}

afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
});

it('requests the Data API with the token id and a bucket size in seconds', async () => {
    vi.mocked(fetchJson).mockResolvedValue({
        data: [
            { timestamp: 20, price: 0.4, resolution_seconds: 300 },
            { timestamp: 10, price: 0, resolution_seconds: 300 },
        ],
    });

    const result = await getPriceHistory({ market: 'token', startTs: 1000, endTs: 1000 + DAY, fidelity: 5 });

    expect(String(vi.mocked(fetchJson).mock.calls[0][0])).toContain(
        'https://data-api.polymarket.com/v2/prices-history?',
    );
    expect(requestedQueries()).toEqual([
        { tokenId: 'token', start: '1000', end: String(1000 + DAY), bucketSeconds: '300' },
    ]);
    expect(result).toEqual({
        history: [
            { t: 10, p: 0 },
            { t: 20, p: 0.4 },
        ],
    });
});

it('splits a window longer than 15 days and merges the slices without duplicates', async () => {
    const start = 1000;
    const end = start + 30 * DAY;
    const boundary = start + 15 * DAY;
    vi.mocked(fetchJson)
        .mockResolvedValueOnce({
            data: [
                { timestamp: start, price: 0.1 },
                { timestamp: boundary, price: 0.2 },
            ],
        })
        .mockResolvedValueOnce({
            data: [
                { timestamp: boundary, price: 0.2 },
                { timestamp: end, price: 0.3 },
            ],
        });

    const result = await getPriceHistory({ market: 'token', startTs: start, endTs: end, fidelity: 180 });

    expect(requestedQueries()).toEqual([
        { tokenId: 'token', start: String(start), end: String(boundary), bucketSeconds: '10800' },
        { tokenId: 'token', start: String(boundary), end: String(end), bucketSeconds: '10800' },
    ]);
    expect(result.history).toEqual([
        { t: start, p: 0.1 },
        { t: boundary, p: 0.2 },
        { t: end, p: 0.3 },
    ]);
});

it('ends an open window at the current time', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T00:00:00Z'));
    const now = Date.parse('2026-12-11T00:00:00Z') / 1000;
    vi.mocked(fetchJson).mockResolvedValue({ data: [] });

    await getPriceHistory({ market: 'token', startTs: now - 20 * DAY });

    expect(requestedQueries()).toEqual([
        { tokenId: 'token', start: String(now - 20 * DAY), end: String(now - 5 * DAY) },
        { tokenId: 'token', start: String(now - 5 * DAY), end: String(now) },
    ]);
});

it('sends an interval preset as a single request', async () => {
    vi.mocked(fetchJson).mockResolvedValue({ data: [{ timestamp: 10, price: 0.5 }] });

    const result = await getPriceHistory({ market: 'token', interval: 'max', fidelity: 720 });

    expect(requestedQueries()).toEqual([{ tokenId: 'token', interval: 'max', bucketSeconds: '43200' }]);
    expect(result.history).toEqual([{ t: 10, p: 0.5 }]);
});

it('throws the error the Data API reports', async () => {
    vi.mocked(fetchJson).mockResolvedValue({ error: 'tokenId is required' });

    await expect(getPriceHistory({ market: '', interval: 'max' })).rejects.toThrow('tokenId is required');
});
