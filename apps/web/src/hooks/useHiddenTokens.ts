import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getHiddenTokens } from '#/providers/firefly/endpoint/tokenUserVisibility.js';

/** Raw list cache — `useToggleHideToken` optimistically edits this list in place. */
export const HIDDEN_TOKENS_QUERY_KEY = ['hidden-tokens'] as const;

const EMPTY_SET = new Set<string>();

type HiddenTokenList = Awaited<ReturnType<typeof getHiddenTokens>>;

// Module-level so the reference is stable. React Query only reuses a `select` result
// when the function identity is unchanged; an inline arrow produced a fresh Set on
// every render, which made every `useMemo([hiddenKeys])` downstream recompute per render.
function selectHiddenKeys(list: HiddenTokenList | null | undefined) {
    return new Set((list ?? []).map((x) => getHiddenTokenKey(x.chain_id, x.address)));
}

/**
 * The signed-in user's hidden tokens, as a set of `getHiddenTokenKey` keys.
 * Disabled (empty) when logged out. `select` derives the set at read time so
 * renderers re-derive visibility without extra cache copies.
 */
export function useHiddenTokens() {
    const isLogin = useIsLoginFirefly();
    const result = useQuery({
        queryKey: HIDDEN_TOKENS_QUERY_KEY,
        enabled: isLogin,
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: () => getHiddenTokens(),
        select: selectHiddenKeys,
    });

    return {
        ...result,
        hiddenKeys: result.data ?? EMPTY_SET,
    };
}

/** Whether a specific contract is in the hidden set (`false` when unknown/logged out). */
export function useIsHiddenToken(chainId?: number, address?: string) {
    const { hiddenKeys } = useHiddenTokens();
    return !!(chainId && address && hiddenKeys.has(getHiddenTokenKey(chainId, address)));
}
