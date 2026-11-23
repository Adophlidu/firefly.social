import { addBreadcrumb, captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { shouldReportError } from '#/observability/reportError.js';

function serializeKey(key: unknown): string {
    return key ? JSON.stringify(key).substring(0, 200) : 'unknown';
}

/** A QueryClient that reports query/mutation failures to the exception tracker. */
export function createCampaignQueryClient(): QueryClient {
    const queryCache = new QueryCache({
        onError: (error, query) => {
            // Only report after a first success — a never-successful query is the
            // expected signed-out / pre-campaign state, not a regression.
            if (query.state.dataUpdateCount === 0) return;

            if (shouldReportError(error)) {
                console.warn('[react-query]', 'query failed', query.queryKey, error);
                captureException(ExceptionId.REACT_QUERY_ERROR, error, {
                    handler: 'QueryCache.onError',
                    queryKey: serializeKey(query.queryKey),
                });
            }

            // The breadcrumb buffer is module-level; keep per-request state off warm SSR instances.
            if (typeof window !== 'undefined') {
                addBreadcrumb({
                    type: 'query',
                    level: 'error',
                    category: 'query',
                    message: error instanceof Error ? error.message : 'query error',
                    data: { queryKey: serializeKey(query.queryKey) },
                });
            }
        },
    });

    const mutationCache = new MutationCache({
        onError: (error, _variables, _context, mutation) => {
            // The only capture point for mutation failures — callers that toast usually discard the error.
            if (shouldReportError(error)) {
                console.warn('[react-query]', 'mutation failed', mutation.options.mutationKey ?? 'unknown', error);
                captureException(ExceptionId.REACT_QUERY_ERROR, error, {
                    handler: 'MutationCache.onError',
                    mutationKey: serializeKey(mutation.options.mutationKey),
                });
            }

            if (typeof window !== 'undefined') {
                addBreadcrumb({
                    type: 'mutation',
                    level: 'error',
                    category: 'mutation',
                    message: error instanceof Error ? error.message : 'mutation error',
                    data: { mutationKey: serializeKey(mutation.options.mutationKey) },
                });
            }
        },
    });

    return new QueryClient({
        queryCache,
        mutationCache,
        defaultOptions: {
            queries: {
                retry: 2,
                staleTime: 1000 * 60, // 1 minute
            },
        },
    });
}
