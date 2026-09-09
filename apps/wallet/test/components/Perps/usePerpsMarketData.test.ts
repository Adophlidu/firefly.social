/// @vitest-environment jsdom

import type { PerpAssetContext } from '@dimensiondev/perps-core';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';

const mocks = vi.hoisted(() => ({
    markets: [{ universe: [{ name: 'BTC', szDecimals: 3, maxLeverage: 20 }] }],
    client: {
        info: { metaAndAssetCtxs: vi.fn() },
        subscriptions: { allDexsAssetCtxs: vi.fn() },
    },
    captureException: vi.fn(),
    unsubscribe: vi.fn(),
}));

vi.mock('@dimensiondev/perps-react', () => ({
    usePerpsClient: () => mocks.client,
    usePerpsMarkets: () => ({ data: mocks.markets }),
}));
vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime' },
}));

function context(midPx: string): PerpAssetContext {
    return {
        midPx,
        markPx: '100',
        prevDayPx: '100',
        dayNtlVlm: '1000',
        dayBaseVlm: '10',
        funding: '0',
        openInterest: '100',
        oraclePx: '100',
        premium: '0',
        impactPxs: ['99', '101'],
    };
}

let currentState: ReturnType<typeof usePerpsMarketData> | undefined;
let root: Root;
let failureController: AbortController;
let onContexts: (event: { ctxs: Array<[string, PerpAssetContext[]]> }) => void;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness() {
    currentState = usePerpsMarketData('BTC-USDC');
    return null;
}

async function renderHook() {
    await act(async () => root.render(createElement(Harness)));
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    root = createRoot(document.createElement('div'));
    failureController = new AbortController();
    mocks.unsubscribe.mockResolvedValue(undefined);
    mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('101')]]);
    mocks.client.subscriptions.allDexsAssetCtxs.mockImplementation((listener) => {
        onContexts = listener;
        return Promise.resolve({ unsubscribe: mocks.unsubscribe, failureSignal: failureController.signal });
    });
});

afterEach(() => {
    act(() => root.unmount());
    currentState = undefined;
    vi.useRealTimers();
});

describe('Perpetuals market data', () => {
    it('loads the HTTP price without waiting for the first stream event', async () => {
        await renderHook();

        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('101');
        await act(async () => vi.advanceTimersByTimeAsync(11_000));
        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('101');
        expect(mocks.client.info.metaAndAssetCtxs).toHaveBeenCalledTimes(1);
    });

    it('refreshes HTTP prices when an otherwise connected stream stops sending updates', async () => {
        await renderHook();
        act(() => onContexts({ ctxs: [['', [context('102')]]] }));
        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('103')]]);

        await act(async () => vi.advanceTimersByTimeAsync(15_000));
        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('103');
        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('104')]]);
        await act(async () => vi.advanceTimersByTimeAsync(5_000));
        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('104');
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('keeps a newer stream price when an older HTTP snapshot arrives later', async () => {
        const snapshot = Promise.withResolvers<unknown>();
        mocks.client.info.metaAndAssetCtxs.mockReturnValueOnce(snapshot.promise);
        await renderHook();

        act(() => onContexts({ ctxs: [['', [context('102')]]] }));
        await act(async () => snapshot.resolve([mocks.markets[0], [context('101')]]));

        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('102');
    });

    it('polls HTTP prices after the initial subscription fails', async () => {
        const error = new Error('Subscription failed');
        mocks.client.subscriptions.allDexsAssetCtxs.mockRejectedValueOnce(error);
        await renderHook();
        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('103')]]);

        await act(async () => vi.advanceTimersByTimeAsync(5_000));

        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('103');
        expect(mocks.captureException).toHaveBeenCalledWith('runtime', error, {
            handler: 'usePerpsMarketData',
            op: 'allDexsAssetCtxs',
        });
    });

    it('polls after a subscription failure signal and stops polling when the stream recovers', async () => {
        await renderHook();
        await act(async () => failureController.abort(new Error('Resubscription failed')));
        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('104')]]);
        await act(async () => vi.advanceTimersByTimeAsync(5_000));
        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('104');

        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('105')]]);
        await act(async () => onContexts({ ctxs: [['', [context('105')]]] }));
        const callsAfterRecovery = mocks.client.info.metaAndAssetCtxs.mock.calls.length;
        for (let tick = 0; tick < 3; tick += 1) {
            await act(async () => vi.advanceTimersByTimeAsync(5_000));
            act(() => onContexts({ ctxs: [['', [context('105')]]] }));
        }

        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('105');
        expect(mocks.client.info.metaAndAssetCtxs).toHaveBeenCalledTimes(callsAfterRecovery);
    });

    it('continues polling after an HTTP failure and cancels pending work on unmount', async () => {
        mocks.client.subscriptions.allDexsAssetCtxs.mockRejectedValueOnce(new Error('Subscription failed'));
        await renderHook();
        mocks.client.info.metaAndAssetCtxs.mockRejectedValueOnce(new Error('HTTP failed'));
        await act(async () => vi.advanceTimersByTimeAsync(5_000));
        mocks.client.info.metaAndAssetCtxs.mockResolvedValue([mocks.markets[0], [context('106')]]);
        await act(async () => vi.advanceTimersByTimeAsync(5_000));
        expect(currentState?.coinInfo?.assetCtx?.midPx).toBe('106');

        act(() => root.render(null));
        const callsBeforeUnmount = mocks.client.info.metaAndAssetCtxs.mock.calls.length;
        const signal = mocks.client.info.metaAndAssetCtxs.mock.lastCall?.[1] as AbortSignal;
        await vi.advanceTimersByTimeAsync(15_000);
        expect(signal.aborted).toBe(true);
        expect(mocks.client.info.metaAndAssetCtxs).toHaveBeenCalledTimes(callsBeforeUnmount);
    });

    it('removes the failure listener and unsubscribes on unmount', async () => {
        await renderHook();
        act(() => root.render(null));
        failureController.abort(new Error('Disposed subscription'));

        expect(mocks.unsubscribe).toHaveBeenCalledOnce();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });
});
