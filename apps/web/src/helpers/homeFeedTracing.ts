import { type Attributes, type Span, SpanStatusCode, trace } from '@opentelemetry/api';

const HOME_FEED_TRACER_NAME = 'firefly-web.home-feed';

export class HomeFeedProviderTimeoutError extends Error {
    override name = 'HomeFeedProviderTimeoutError';
}

interface HomeFeedTraceAttributes {
    cache_age_ms?: number;
    duration_ms?: number;
    item_count?: number;
    route: string;
    source?: string;
    timeout_ms?: number;
}

function toOpenTelemetryAttributes(attributes: HomeFeedTraceAttributes): Attributes {
    return {
        route: attributes.route,
        ...(attributes.cache_age_ms === undefined ? {} : { cache_age_ms: attributes.cache_age_ms }),
        ...(attributes.duration_ms === undefined ? {} : { duration_ms: attributes.duration_ms }),
        ...(attributes.item_count === undefined ? {} : { item_count: attributes.item_count }),
        ...(attributes.source === undefined ? {} : { source: attributes.source }),
        ...(attributes.timeout_ms === undefined ? {} : { timeout_ms: attributes.timeout_ms }),
    };
}

function resolveOutcome(error: unknown) {
    if (error instanceof HomeFeedProviderTimeoutError) return 'timeout';
    if (error instanceof Error && error.name === 'AbortError') return 'aborted';
    return 'error';
}

export function getHomeFeedTelemetryTimestamp(): number {
    return Math.round(performance.timeOrigin + performance.now());
}

export function getHomeFeedCacheAge(generatedAt: number): number {
    return Math.max(0, getHomeFeedTelemetryTimestamp() - generatedAt);
}

export async function traceHomeFeed<T>(
    name: 'home.feed.serve' | 'home.feed.cache_fill' | 'home.feed.provider',
    attributes: HomeFeedTraceAttributes,
    load: (span: Span) => Promise<T>,
): Promise<T> {
    // Resolve the tracer after Next has registered and wrapped the provider for
    // Cache Components. A module-scoped ProxyTracer can bypass that wrapper and
    // let the SDK's internal Date.now() leak into the prerender context.
    const tracer = trace.getTracer(HOME_FEED_TRACER_NAME);
    return tracer.startActiveSpan(
        name,
        { attributes: toOpenTelemetryAttributes(attributes) },
        async (span): Promise<T> => {
            const startedAt = attributes.duration_ms === undefined ? performance.now() : undefined;
            try {
                const value = await load(span);
                span.setAttribute('outcome', 'success');
                return value;
            } catch (error) {
                span.setAttribute('outcome', resolveOutcome(error));
                span.setStatus({ code: SpanStatusCode.ERROR });
                throw error;
            } finally {
                if (startedAt !== undefined) span.setAttribute('duration_ms', performance.now() - startedAt);
                span.end();
            }
        },
    );
}

export async function recordHomeFeedServeTrace(
    attributes: HomeFeedTraceAttributes,
    failure?: { error: unknown },
): Promise<void> {
    try {
        await traceHomeFeed('home.feed.serve', attributes, async () => {
            if (failure) throw failure.error;
        });
    } catch {
        // Telemetry must not turn a post-response callback into another
        // application error or mask the render's original failure.
    }
}
