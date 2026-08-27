import { beforeEach, describe, expect, test, vi } from 'vitest';

const { span, startActiveSpan } = vi.hoisted(() => {
    const span = {
        end: vi.fn(),
        setAttribute: vi.fn(),
        setStatus: vi.fn(),
    };
    return {
        span,
        startActiveSpan: vi.fn((_name: string, _options: unknown, callback: (activeSpan: typeof span) => unknown) =>
            callback(span),
        ),
    };
});

vi.mock('@opentelemetry/api', () => ({
    SpanStatusCode: { ERROR: 2 },
    trace: { getTracer: () => ({ startActiveSpan }) },
}));

import {
    getHomeFeedCacheAge,
    getHomeFeedTelemetryTimestamp,
    HomeFeedProviderTimeoutError,
    recordHomeFeedServeTrace,
    traceHomeFeed,
} from '#/helpers/homeFeedTracing.js';

describe('traceHomeFeed', () => {
    beforeEach(() => {
        span.end.mockClear();
        span.setAttribute.mockClear();
        span.setStatus.mockClear();
        startActiveSpan.mockClear();
    });

    test('ends a successful span with bounded outcome attributes', async () => {
        const performanceNow = vi.spyOn(performance, 'now').mockReturnValueOnce(100).mockReturnValueOnce(125);

        await expect(traceHomeFeed('home.feed.serve', { route: 'posts' }, () => Promise.resolve('ok'))).resolves.toBe(
            'ok',
        );

        expect(span.setAttribute).toHaveBeenCalledWith('outcome', 'success');
        expect(span.setAttribute).toHaveBeenCalledWith('duration_ms', 25);
        expect(span.end).toHaveBeenCalledOnce();
        expect(startActiveSpan).toHaveBeenCalledWith(
            'home.feed.serve',
            { attributes: { route: 'posts' } },
            expect.any(Function),
        );
        performanceNow.mockRestore();
    });

    test('uses a prerender-safe epoch timestamp and clamps clock drift', () => {
        const performanceNow = vi.spyOn(performance, 'now').mockReturnValue(25);
        const timestamp = getHomeFeedTelemetryTimestamp();

        expect(timestamp).toBe(Math.round(performance.timeOrigin + 25));
        expect(getHomeFeedCacheAge(timestamp - 10)).toBe(10);
        expect(getHomeFeedCacheAge(timestamp + 10)).toBe(0);
        performanceNow.mockRestore();
    });

    test('preserves an await duration captured before a deferred serve span starts', async () => {
        const performanceNow = vi.spyOn(performance, 'now');

        await traceHomeFeed('home.feed.serve', { cache_age_ms: 50, duration_ms: 25, route: 'posts' }, () =>
            Promise.resolve(),
        );

        expect(startActiveSpan).toHaveBeenCalledWith(
            'home.feed.serve',
            { attributes: { cache_age_ms: 50, duration_ms: 25, route: 'posts' } },
            expect.any(Function),
        );
        expect(span.setAttribute).not.toHaveBeenCalledWith('duration_ms', expect.anything());
        expect(performanceNow).not.toHaveBeenCalled();
        performanceNow.mockRestore();
    });

    test('classifies provider deadlines without recording exception details', async () => {
        await expect(
            traceHomeFeed('home.feed.provider', { route: 'posts', source: 'Lens' }, () =>
                Promise.reject(new HomeFeedProviderTimeoutError()),
            ),
        ).rejects.toBeInstanceOf(HomeFeedProviderTimeoutError);

        expect(span.setAttribute).toHaveBeenCalledWith('outcome', 'timeout');
        expect(span.setStatus).toHaveBeenCalledWith({ code: 2 });
        expect(span.end).toHaveBeenCalledOnce();
        expect(span).not.toHaveProperty('recordException');
    });

    test('records and contains a deferred serve failure', async () => {
        await expect(
            recordHomeFeedServeTrace({ duration_ms: 25, route: 'posts' }, { error: new Error('Unavailable') }),
        ).resolves.toBeUndefined();

        expect(span.setAttribute).toHaveBeenCalledWith('outcome', 'error');
        expect(span.setStatus).toHaveBeenCalledWith({ code: 2 });
        expect(span.end).toHaveBeenCalledOnce();
    });
});
