import { addBreadcrumb, captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { MutationCache, QueryCache, QueryClient, type QueryClientConfig } from '@tanstack/react-query';

/**
 * Error types that should be ignored (handled elsewhere or expected)
 */
const IGNORED_ERROR_NAMES = [
    'AbortError', // User-cancelled requests
    'ForbiddenError', // Handled by AuthGuard
    'FireflyUnauthorizedError', // Handled by the signed-out screen (global-error boundary)
    'SessionExpiredError', // Handled by session management
    'AccountSuspendedError', // Handled by SuspendedAccountFallback
    'TwitterAppCredentialRevokedError', // Handled by checkTwitterAppCredentialError (re-login prompt)
];

/**
 * Checks if error should be reported to exception tracker
 */
function shouldReportQueryError(error: unknown): boolean {
    if (!(error instanceof Error)) return true;

    // Skip ignored error types
    if (IGNORED_ERROR_NAMES.includes(error.name)) {
        return false;
    }

    // Skip user-cancelled operations
    if (error.message.includes('aborted') || error.message.includes('cancelled')) {
        return false;
    }

    return true;
}

/**
 * A dead X app key (the pre-OAuth2-migration client key that lost its paid plan)
 * makes every X request fail with a "spend cap" style 403. Nudge the user to sign
 * in to X again. `showToast` is false where the caller already surfaces its own
 * message (mutation hooks). Lazy import keeps this central module cycle-free.
 */
function promptReloginOnRevokedTwitterCredential(error: unknown, showToast: boolean) {
    if (
        typeof window === 'undefined' ||
        !(error instanceof Error) ||
        error.name !== 'TwitterAppCredentialRevokedError'
    ) {
        return;
    }
    void import('#/providers/twitter/checkTwitterAppCredentialError.js')
        .then((module) => module.checkTwitterAppCredentialError(error, { showToast }))
        .catch(() => undefined);
}

function createQueryCache() {
    const cache = new QueryCache({
        onError: (error, query) => {
            // Any X read (profile, timeline, mention card) can trip the dead app key.
            // Reads have no other error surface here, so show the toast too.
            promptReloginOnRevokedTwitterCredential(error, true);

            // Only report errors after initial success (reduces noise from expected failures)
            // If query has never succeeded, it might be a permission/auth issue that's expected
            if (query.state.dataUpdateCount === 0) {
                return;
            }

            if (shouldReportQueryError(error)) {
                captureException(ExceptionId.REACT_QUERY_ERROR, error, {
                    queryKey: JSON.stringify(query.queryKey).substring(0, 200),
                    handler: 'QueryCache.onError',
                    errorType: 'query',
                });
            }

            // Record the failed query as a breadcrumb (browser only — the SDK buffer
            // is module-level and must not accumulate per-request state on warm SSR instances).
            if (typeof window !== 'undefined') {
                addBreadcrumb({
                    type: 'query',
                    level: 'error',
                    category: 'query',
                    message: error instanceof Error ? error.message : 'query error',
                    data: { queryKey: JSON.stringify(query.queryKey).substring(0, 200) },
                });
            }
        },
    });

    // Emit a "start" breadcrumb when a new query key is registered (browser only).
    // 'added' fires once per distinct key on mount — bounded, not per-refetch.
    if (typeof window !== 'undefined') {
        cache.subscribe((event) => {
            if (event.type !== 'added') return;
            addBreadcrumb({
                type: 'query',
                level: 'info',
                category: 'query',
                message: 'query',
                data: { queryKey: JSON.stringify(event.query.queryKey).substring(0, 200) },
            });
        });
    }

    return cache;
}

function createMutationCache() {
    const cache = new MutationCache({
        onError: (error, _variables, _context, mutation) => {
            // Covers every X write (bookmark, mute, block, report, …), not just the
            // few hooks patched directly. Mutation hooks already toast, so modal only.
            promptReloginOnRevokedTwitterCredential(error, false);

            if (shouldReportQueryError(error)) {
                captureException(ExceptionId.REACT_QUERY_ERROR, error, {
                    mutationKey: mutation.options.mutationKey
                        ? JSON.stringify(mutation.options.mutationKey).substring(0, 200)
                        : 'unknown',
                    handler: 'MutationCache.onError',
                    errorType: 'mutation',
                });
            }

            if (typeof window !== 'undefined') {
                addBreadcrumb({
                    type: 'mutation',
                    level: 'error',
                    category: 'mutation',
                    message: error instanceof Error ? error.message : 'mutation error',
                    data: {
                        mutationKey: mutation.options.mutationKey
                            ? JSON.stringify(mutation.options.mutationKey).substring(0, 200)
                            : 'unknown',
                    },
                });
            }
        },
    });

    // Emit a "start" breadcrumb when a mutation is invoked (browser only).
    if (typeof window !== 'undefined') {
        cache.subscribe((event) => {
            if (event.type !== 'added') return;
            addBreadcrumb({
                type: 'mutation',
                level: 'info',
                category: 'mutation',
                message: 'mutation',
                data: {
                    mutationKey: event.mutation.options.mutationKey
                        ? JSON.stringify(event.mutation.options.mutationKey).substring(0, 200)
                        : 'unknown',
                },
            });
        });
    }

    return cache;
}

const defaultQueryClientOptions: QueryClientConfig['defaultOptions'] = {
    queries: {
        refetchOnWindowFocus: false,
        staleTime: (query) => {
            const primaryScope = query.queryKey[0];
            if (primaryScope === 'firefly-profile' || primaryScope === 'profile') return 0;
            return 60_000;
        },
    },
};

const queryCache = createQueryCache();
const mutationCache = createMutationCache();

export const queryClientConfig: QueryClientConfig = {
    queryCache,
    mutationCache,
    defaultOptions: defaultQueryClientOptions,
};

/** Request-scoped QueryClient for SSR dehydration. Avoids serializing the global cache. */
export function createServerQueryClient() {
    return new QueryClient({
        queryCache: createQueryCache(),
        mutationCache: createMutationCache(),
        defaultOptions: defaultQueryClientOptions,
    });
}

export const queryClient = new QueryClient(queryClientConfig);

/**
 * Per-request QueryClient on the server, the shared singleton on the browser.
 *
 * Paired with `useState(getQueryClient)` in `QueryClientProviders`, the server gets one
 * isolated client per request (fresh `QueryCache`/`MutationCache`), so the module-level
 * cache cannot leak across ISR regenerations on warm instances — the cause of React
 * hydration error #418 on SSR'd feeds (a warm instance served a previous regeneration's
 * cached feed as a no-op cache hit, which `useSuspenseInfiniteQuery` prefers over the
 * fresh `initialData` and which `ReactQueryStreamedHydration` never re-streams).
 *
 * On the browser this returns the `queryClient` singleton, so the modules that import it
 * directly stay in sync with the provider.
 */
export function getQueryClient(): QueryClient {
    return typeof window === 'undefined' ? createServerQueryClient() : queryClient;
}

if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    Object.defineProperty(window, '__TANSTACK_QUERY_CLIENT__', {
        value: queryClient,
        configurable: true,
    });
}
