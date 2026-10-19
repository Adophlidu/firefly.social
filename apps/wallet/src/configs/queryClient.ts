import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { MutationCache, type Query, QueryCache, QueryClient, type QueryClientConfig } from '@tanstack/react-query';

import { InsufficientGasError, InvalidPolymarketAccountError } from '#/constants/error.js';

/**
 * Set on a background prefetch: its failure is reported only if something on screen uses the query, since
 * nobody sees an unobserved prefetch fail and the page that needs it fetches again.
 */
export const SILENT_PREFETCH_META = { silentWhenUnobserved: true } as const;

export function shouldReportError(error: unknown, query?: Pick<Query, 'meta' | 'getObserversCount'>): boolean {
    if (query?.meta?.silentWhenUnobserved && query.getObserversCount() === 0) return false;
    if (error instanceof DOMException && error.name === 'AbortError') return false;
    if (error instanceof InvalidPolymarketAccountError) return false;
    if (error instanceof InsufficientGasError) return false;
    return true;
}

const queryClientConfig: QueryClientConfig = {
    queryCache: new QueryCache({
        onError(error, query) {
            if (shouldReportError(error, query)) {
                captureException(ExceptionId.REACT_QUERY_ERROR, error, { handler: 'QueryCache' });
            }
        },
    }),
    mutationCache: new MutationCache({
        onError(error) {
            if (shouldReportError(error)) {
                captureException(ExceptionId.REACT_QUERY_ERROR, error, { handler: 'MutationCache' });
            }
        },
    }),
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            staleTime: (query) => {
                const primaryScope = query.queryKey[0];
                if (primaryScope === 'firefly-profile' || primaryScope === 'profile') return 0;
                return 60_000;
            },
        },
    },
};

export const queryClient = new QueryClient(queryClientConfig);
