'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useSuspenseQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { SearchNoResultsDescription, SearchNoResultsMessage } from '#/components/Search/SearchNoResultsMessage.js';
import { SearchTokenResults } from '#/components/Search/SearchTokenResults.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { normalizeTokenSearchKeyword, resolveTokenSearchGroups } from '#/helpers/resolveTokenSearchGroups.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { findRWATokensByStockCandidates, searchRWATokens } from '#/providers/firefly/endpoint/searchRWATokens.js';
import { searchTokensBulk } from '#/providers/firefly/worker/searchTokensBulk.js';
import type { SearchResultState } from '#/store/useSearchStore.js';

function isTokenVisible(hiddenKeys: ReadonlySet<string>, chainId?: number, address?: string) {
    return !chainId || !address || !hiddenKeys.has(getHiddenTokenKey(chainId, address));
}

type Props = Pick<SearchResultState, 'searchKeyword'>;

export const SearchTokenContent = memo<Props>(function SearchTokenContent({ searchKeyword }) {
    const { hiddenKeys } = useHiddenTokens();

    const {
        data: { groups, failedSourceCount },
        isFetching,
        refetch,
    } = useSuspenseQuery({
        queryKey: ['search-token-groups', searchKeyword],
        queryFn: async () => {
            const normalizedKeyword = normalizeTokenSearchKeyword(searchKeyword);
            if (!normalizedKeyword) return { groups: resolveTokenSearchGroups([], []), failedSourceCount: 0 };

            const [tokensResult, rwaSearchResult] = await Promise.allSettled([
                searchTokensBulk(normalizedKeyword, true),
                searchRWATokens(normalizedKeyword),
            ]);
            const tokens = tokensResult.status === 'fulfilled' ? tokensResult.value : [];
            let rwaTokens = rwaSearchResult.status === 'fulfilled' ? rwaSearchResult.value : [];
            let rwaSourceFailed = rwaSearchResult.status === 'rejected';

            if (!rwaTokens.length && tokensResult.status === 'fulfilled') {
                try {
                    const exactRWATokens = await findRWATokensByStockCandidates(tokens);
                    if (exactRWATokens.length) {
                        rwaTokens = exactRWATokens;
                        rwaSourceFailed = false;
                    }
                } catch {
                    rwaSourceFailed = true;
                }
            }

            return {
                groups: resolveTokenSearchGroups(tokens, rwaTokens),
                failedSourceCount: Number(tokensResult.status === 'rejected') + Number(rwaSourceFailed),
            };
        },
    });

    const visibleGroups = useMemo(
        () => ({
            rwa: groups.rwa.filter((token) => isTokenVisible(hiddenKeys, token.chain_id, token.token_contract_address)),
            coins: groups.coins.filter((token) => isTokenVisible(hiddenKeys, token.chainId, token.address)),
            dex: groups.dex.filter((token) => isTokenVisible(hiddenKeys, token.chainId, token.address)),
        }),
        [groups, hiddenKeys],
    );
    const hasResults = Boolean(visibleGroups.rwa.length || visibleGroups.coins.length || visibleGroups.dex.length);
    const errorNotice = failedSourceCount ? (
        <div
            className="m-4 flex items-center justify-between gap-3 rounded-xl bg-lightBg px-4 py-3 text-sm text-main"
            role="alert"
        >
            <span>
                {failedSourceCount === 2 ? (
                    <Trans>Search results could not be loaded.</Trans>
                ) : (
                    <Trans>Some search results could not be loaded.</Trans>
                )}
            </span>
            <button
                type="button"
                className="shrink-0 font-semibold text-highlight disabled:opacity-50"
                disabled={isFetching}
                onClick={() => void refetch()}
            >
                <Trans>Retry</Trans>
            </button>
        </div>
    ) : null;

    if (!hasResults) {
        // NOTE: no redirect here. During a client-side navigation the page can
        // render once with the previous (empty) search params before the new
        // query arrives; a redirect in that render would bounce the user back
        // to the explore page (FW-8127). The empty state below is transient.
        if (errorNotice) return errorNotice;
        return (
            <NoResultsFallback
                message={<SearchNoResultsMessage keyword={searchKeyword} />}
                description={<SearchNoResultsDescription keyword={searchKeyword} />}
            />
        );
    }

    return (
        <>
            {errorNotice}
            <SearchTokenResults key={searchKeyword} groups={visibleGroups} searchKeyword={searchKeyword} />
        </>
    );
});
