'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { SearchableRWATokenItem } from '#/components/Search/SearchableRWATokenItem.js';
import { SearchableTokenItem } from '#/components/Search/SearchableTokenItem.js';
import { SearchNoResultsDescription, SearchNoResultsMessage } from '#/components/Search/SearchNoResultsMessage.js';
import type { TokenSearchGroups } from '#/helpers/resolveTokenSearchGroups.js';

type SearchTokenCategory = keyof TokenSearchGroups;

interface SearchTokenResultsProps {
    groups: TokenSearchGroups;
    searchKeyword: string;
}

function getInitialCategory(groups: TokenSearchGroups): SearchTokenCategory {
    if (groups.rwa.length) return 'rwa';
    if (groups.coins.length) return 'coins';
    return 'dex';
}

export const SearchTokenResults = memo<SearchTokenResultsProps>(function SearchTokenResults({ groups, searchKeyword }) {
    const [category, setCategory] = useState<SearchTokenCategory>(() => getInitialCategory(groups));

    return (
        <>
            <div className="flex gap-2 px-4 py-3">
                <button
                    type="button"
                    aria-pressed={category === 'rwa'}
                    className={cn('h-6 rounded-lg px-1.5 text-sm font-medium leading-6', {
                        'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main': category === 'rwa',
                        'bg-lightBg text-second': category !== 'rwa',
                    })}
                    onClick={() => setCategory('rwa')}
                >
                    <Trans>Tokenized Stock</Trans>
                </button>
                <button
                    type="button"
                    aria-pressed={category === 'coins'}
                    className={cn('h-6 rounded-lg px-1.5 text-sm font-medium leading-6', {
                        'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main': category === 'coins',
                        'bg-lightBg text-second': category !== 'coins',
                    })}
                    onClick={() => setCategory('coins')}
                >
                    <Trans>Coins</Trans>
                </button>
                <button
                    type="button"
                    aria-pressed={category === 'dex'}
                    className={cn('h-6 rounded-lg px-1.5 text-sm font-medium leading-6', {
                        'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main': category === 'dex',
                        'bg-lightBg text-second': category !== 'dex',
                    })}
                    onClick={() => setCategory('dex')}
                >
                    <Trans>Dex</Trans>
                </button>
            </div>
            {category === 'rwa' ? (
                groups.rwa.length ? (
                    groups.rwa.map((token) => (
                        <SearchableRWATokenItem
                            key={`${token.chain_id}-${token.token_contract_address}`}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
            {category === 'coins' ? (
                groups.coins.length ? (
                    groups.coins.map((token) => (
                        <SearchableTokenItem
                            key={`${token.id}-${token.address}`}
                            className="border-b border-line !p-4"
                            showMarketCap
                            showRank={false}
                            showSymbolInTitle={false}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
            {category === 'dex' ? (
                groups.dex.length ? (
                    groups.dex.map((token) => (
                        <SearchableTokenItem
                            key={`${token.id}-${token.address}`}
                            className="border-b border-line !p-4"
                            showMarketCap
                            showRank={false}
                            showSymbolInTitle={false}
                            token={token}
                        />
                    ))
                ) : (
                    <NoResultsFallback
                        message={<SearchNoResultsMessage keyword={searchKeyword} />}
                        description={<SearchNoResultsDescription keyword={searchKeyword} />}
                    />
                )
            ) : null}
        </>
    );
});
