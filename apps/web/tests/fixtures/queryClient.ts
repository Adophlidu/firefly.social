import { QueryClient, QueryClientProvider, type QueryClientConfig } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';

/**
 * A `QueryClient` that never retries, so a rejected query settles on the first
 * attempt instead of stalling the test behind the default backoff.
 */
export function createTestQueryClient(config?: QueryClientConfig) {
    return new QueryClient({
        ...config,
        defaultOptions: {
            ...config?.defaultOptions,
            queries: { retry: false, ...config?.defaultOptions?.queries },
            mutations: { retry: false, ...config?.defaultOptions?.mutations },
        },
    });
}

/** A `renderHook`/`render` wrapper that provides the given (or a fresh non-retrying) client. */
export function createQueryClientWrapper(client: QueryClient = createTestQueryClient()) {
    return function QueryClientWrapper({ children }: { children?: ReactNode }) {
        return createElement(QueryClientProvider, { client }, children);
    };
}
