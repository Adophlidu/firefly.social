'use client';

import { TokenPlatformType } from '@dimensiondev/enums';
import { Empty } from '@dimensiondev/ui/Empty';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import type { TokenWithMarket } from '@dimensiondev/workers-token';
import { Trans } from '@lingui/react/macro';
import { useSuspenseQuery } from '@tanstack/react-query';
import { redirect } from 'next/navigation.js';
import { useState } from 'react';

import { SearchableTokenItem } from '#/components/Search/SearchableTokenItem.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { searchTokensBulk } from '#/providers/firefly/worker/searchTokensBulk.js';
import { useSearchStateStore } from '#/store/useSearchStore.js';

export function SearchTokenContent() {
    const { searchKeyword } = useSearchStateStore();
    const { hiddenKeys } = useHiddenTokens();
    const [expandMap, setExpandMap] = useState<Partial<Record<TokenPlatformType | 'unknown', boolean>>>({});

    const { data: groups } = useSuspenseQuery({
        queryKey: ['search-tokens', searchKeyword],
        queryFn: async () => {
            if (!searchKeyword) return [];
            return searchTokensBulk(searchKeyword, true);
        },
        select(tokens) {
            if (!tokens) return [];
            const cexCoins: TokenWithMarket[] = [];
            const dexCoins: TokenWithMarket[] = [];
            const normalCoins: TokenWithMarket[] = [];
            const groups: Array<{ group: TokenPlatformType | 'unknown'; tokens: TokenWithMarket[] }> = [];

            tokens.forEach((token) => {
                if (token.platform_type === TokenPlatformType.Cex) {
                    cexCoins.push(token);
                } else if (token.platform_type === TokenPlatformType.Dex) {
                    dexCoins.push(token);
                } else {
                    normalCoins.push(token);
                }
            });
            if (cexCoins.length)
                groups.push({
                    group: TokenPlatformType.Cex,
                    tokens: cexCoins,
                });

            if (dexCoins.length)
                groups.push({
                    group: TokenPlatformType.Dex,
                    tokens: dexCoins,
                });

            if (normalCoins.length)
                groups.push({
                    group: 'unknown',
                    tokens: normalCoins,
                });
            return groups;
        },
    });

    // Hidden tokens are filtered at render time — the shared ['search-tokens'] cache stays untouched.
    // CEX rows carry no chainId/address pair and are never hidden.
    const visibleGroups = groups
        .map(({ group, tokens }) => ({
            group,
            tokens: tokens.filter(
                (x) => !(x.chainId && x.address && hiddenKeys.has(getHiddenTokenKey(x.chainId, x.address))),
            ),
        }))
        .filter((x) => x.tokens.length);

    if (!visibleGroups.length) {
        if (!searchKeyword) redirect('/explore/tokens/trending');
        return <NoResultsFallback message={<Empty keyword={searchKeyword} />} />;
    }

    return (
        <>
            {visibleGroups.map(({ group, tokens }) => {
                return (
                    <div key={group}>
                        {group !== 'unknown' ? (
                            <h2 className="flex h-10 items-center border-line px-4 text-sm font-bold">
                                {group === TokenPlatformType.Cex ? <Trans>Coins</Trans> : <Trans>Dex</Trans>}
                            </h2>
                        ) : null}
                        {(expandMap[group] ? tokens : tokens.slice(0, 5)).map((token) => (
                            <SearchableTokenItem key={`${token.id}-${token.address}`} token={token} />
                        ))}
                        {tokens.length > 5 ? (
                            <div className="flex w-full items-center justify-center">
                                <div
                                    className="w-full cursor-pointer text-center text-xs font-bold leading-6 text-highlight"
                                    onClick={() => {
                                        setExpandMap((map) => ({
                                            ...map,
                                            [group]: !map[group],
                                        }));
                                    }}
                                >
                                    {expandMap[group] ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                                </div>
                            </div>
                        ) : null}
                    </div>
                );
            })}
        </>
    );
}
