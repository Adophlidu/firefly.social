/// @vitest-environment jsdom

import { useQuery } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { EventId } from '#/providers/types/Telemetry.js';

const { allDexsAssetCtxs, capturePerpsEvent, usePerpsClient, usePerpsMarkets } = vi.hoisted(() => ({
    allDexsAssetCtxs: vi.fn(),
    capturePerpsEvent: vi.fn(),
    usePerpsClient: vi.fn(),
    usePerpsMarkets: vi.fn(),
}));

vi.mock('@dimensiondev/perps-react', () => ({
    perpsQueryKeys: { markets: () => ['perps', 'markets'] },
    usePerpsClient,
    usePerpsMarkets,
}));

vi.mock('#/providers/telemetry/capturePerpsEvent.js', () => ({
    capturePerpsEvent,
    formatPerpsTelemetryToken: (coin: string, maxLeverage?: number) =>
        `${coin}${maxLeverage ? `-${maxLeverage}x` : ''}`,
}));

import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';

const metas = [{ universe: [{ name: 'BTC', szDecimals: 5, maxLeverage: 40 }] }] as const;

interface Ctx {
    markPx: string;
    prevDayPx: string;
    dayNtlVlm: string;
    openInterest: string;
    funding: string;
    oraclePx: string;
}

function ctx(markPx: string): Ctx {
    return { markPx, prevDayPx: '63000', dayNtlVlm: '1000', openInterest: '10', funding: '0.000001', oraclePx: markPx };
}

type StreamListener = (event: { ctxs: Array<[string, Ctx[]]> }) => void;

/** A stream that connects but stays silent until the test emits a frame through the returned `emit`. */
function createSilentStream() {
    let listener: StreamListener | undefined;
    const emit = (event: { ctxs: Array<[string, Ctx[]]> }) => listener?.(event);
    allDexsAssetCtxs.mockImplementation((onEvent: StreamListener) => {
        listener = onEvent;
        return Promise.resolve({ unsubscribe: vi.fn().mockResolvedValue(undefined) });
    });
    return {
        emit,
        connected: () => listener !== undefined,
    };
}

function snapshotResponse(contexts: Array<[string, Ctx[]]>) {
    return {
        ok: true,
        json: async () => ({ success: true, data: { metas, contexts } }),
    } as const;
}

/**
 * `pending` keeps the markets query in flight forever, so the only way `marketsQuery.data` can
 * appear is the snapshot seeding the cache — exactly what the seeding test asserts.
 */
const pending = new Promise<never>(() => {});

function mockMarketsQuery(mode: 'pending' | 'resolved') {
    usePerpsMarkets.mockImplementation(() =>
        useQuery({
            queryKey: ['perps', 'markets'],
            queryFn: () => (mode === 'resolved' ? Promise.resolve(metas) : pending),
        }),
    );
}

describe('usePerpsMarketData', () => {
    beforeEach(() => {
        usePerpsClient.mockReturnValue({ subscriptions: { allDexsAssetCtxs } });
        capturePerpsEvent.mockReset();
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it('seeds the markets cache and the first price from the snapshot', async () => {
        mockMarketsQuery('pending');
        const stream = createSilentStream();
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(snapshotResponse([['', [ctx('64000')]]])));

        const { result } = renderHook(() => usePerpsMarketData('BTC'), {
            wrapper: createQueryClientWrapper(),
        });

        await waitFor(() => expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64000'));
        expect(result.current.isLoading).toBe(false);
        expect(capturePerpsEvent).toHaveBeenCalledWith(
            EventId.PERPS_FIRST_PRICE,
            expect.objectContaining({ source: 'snapshot', token: 'BTC-40x' }),
        );
        expect(stream.connected()).toBe(true);
    });

    it('never lets a late snapshot roll a live stream frame back', async () => {
        mockMarketsQuery('resolved');
        const stream = createSilentStream();
        let resolveSnapshot: (() => void) | undefined;
        vi.stubGlobal(
            'fetch',
            vi.fn().mockImplementation(
                () =>
                    new Promise((done) => {
                        resolveSnapshot = () => done(snapshotResponse([['', [ctx('59000')]]]));
                    }),
            ),
        );

        const { result } = renderHook(() => usePerpsMarketData('BTC'), {
            wrapper: createQueryClientWrapper(),
        });

        await waitFor(() => expect(stream.connected()).toBe(true));
        // The stream frame lands while the snapshot request is still in flight.
        act(() => stream.emit({ ctxs: [['', [ctx('64100')]]] }));
        await waitFor(() => expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64100'));

        act(() => resolveSnapshot?.());
        await waitFor(() => expect(fetch).toHaveBeenCalled());
        // The stale snapshot's price must not replace the newer stream price.
        expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64100');
        expect(capturePerpsEvent).toHaveBeenCalledWith(
            EventId.PERPS_FIRST_PRICE,
            expect.objectContaining({ source: 'stream' }),
        );
    });

    it('keeps waiting for the stream when the snapshot request fails', async () => {
        mockMarketsQuery('resolved');
        const stream = createSilentStream();
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('snapshot unavailable')));

        const { result } = renderHook(() => usePerpsMarketData('BTC'), {
            wrapper: createQueryClientWrapper(),
        });

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(result.current.coinInfo).toBeNull();

        act(() => stream.emit({ ctxs: [['', [ctx('64200')]]] }));
        await waitFor(() => expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64200'));
    });

    it('holds live frames while the page is hidden and shows the latest one on return', async () => {
        mockMarketsQuery('resolved');
        const stream = createSilentStream();
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('snapshot unavailable')));
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);

        const { result } = renderHook(() => usePerpsMarketData('BTC'), {
            wrapper: createQueryClientWrapper(),
        });
        await waitFor(() => expect(stream.connected()).toBe(true));
        act(() => stream.emit({ ctxs: [['', [ctx('64000')]]] }));
        await waitFor(() => expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64000'));

        hidden.mockReturnValue(true);
        act(() => stream.emit({ ctxs: [['', [ctx('64100')]]] }));
        act(() => stream.emit({ ctxs: [['', [ctx('64200')]]] }));
        expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64000');

        hidden.mockReturnValue(false);
        act(() => void document.dispatchEvent(new Event('visibilitychange')));
        expect(result.current.coinInfo?.assetCtx?.markPx).toBe('64200');
        hidden.mockRestore();
    });
});
