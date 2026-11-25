import { Source } from '@dimensiondev/enums';
import type { QueryClient, QueryKey } from '@tanstack/react-query';

const FOLLOWING_QUERY_ROOT = 'following-home';
const scopes = new Map<string, string>();
let nextScope = 1;

/**
 * Keeps account identifiers out of query keys, which may be copied into
 * diagnostics by the global QueryCache. The scope is stable only for this tab.
 */
export function resolveFollowingQueryScope(identity: string | number): string {
    const key = `${identity}`;
    const existing = scopes.get(key);
    if (existing) return existing;

    const scope = `scope-${nextScope}`;
    nextScope += 1;
    scopes.set(key, scope);
    return scope;
}

function rotateFollowingQueryScopes() {
    scopes.clear();
}

/** Prefix of every Following posts timeline, for cross-feed cache patches. */
export const FOLLOWING_POSTS_QUERY_PREFIX = [FOLLOWING_QUERY_ROOT, 'posts'] as const;

export const followingQueryKeys = {
    posts: (scope: string, sources: readonly string[]) => [...FOLLOWING_POSTS_QUERY_PREFIX, scope, ...sources],
    activities: (scope: string, activePlatforms: readonly string[], selectedPlatforms: readonly string[]) => [
        FOLLOWING_QUERY_ROOT,
        'activities',
        scope,
        'active',
        ...activePlatforms,
        'selected',
        ...(selectedPlatforms.length ? selectedPlatforms : ['unfiltered']),
    ],
    transactions: (scope: string, chainId: number | undefined, types: readonly string[]) => [
        FOLLOWING_QUERY_ROOT,
        'transactions',
        scope,
        chainId ?? 'all',
        ...types,
    ],
    prediction: (scope: string, locale: string) => [FOLLOWING_QUERY_ROOT, 'prediction', scope, locale],
    takesAuthors: (scope: string) => [FOLLOWING_QUERY_ROOT, 'takes-authors', scope],
};

const FOLLOWING_QUERY_PREFIXES: QueryKey[] = [
    [FOLLOWING_QUERY_ROOT],
    ['posts', Source.Posts, 'following'],
    ['activities', 'following'],
    ['transactions', 'following'],
    ['bets', 'list', 'following'],
];

/** Cancel active private requests before deleting their cached account data. */
export async function cancelAndRemoveFollowingQueries(
    client: Pick<QueryClient, 'cancelQueries' | 'getQueryCache' | 'removeQueries'>,
) {
    rotateFollowingQueryScopes();
    const viewerScopedFilter = {
        predicate: (query: { meta?: Record<string, unknown> }) => query.meta?.viewerScoped === true,
    };
    const queryHashes = new Set(
        [
            ...FOLLOWING_QUERY_PREFIXES.flatMap((queryKey) => client.getQueryCache().findAll({ queryKey })),
            ...client.getQueryCache().findAll(viewerScopedFilter),
        ].map((query) => query.queryHash),
    );

    await Promise.all([
        ...FOLLOWING_QUERY_PREFIXES.map((queryKey) => client.cancelQueries({ queryKey })),
        client.cancelQueries(viewerScopedFilter),
    ]);
    if (!queryHashes.size) return;

    client.removeQueries({ predicate: (query) => queryHashes.has(query.queryHash) });
}
