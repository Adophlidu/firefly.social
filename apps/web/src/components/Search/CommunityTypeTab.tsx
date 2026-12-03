'use client';

import { ClubType, SearchType } from '@dimensiondev/enums';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { cn } from '@dimensiondev/utils/cn';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { Trans, useLingui } from '@lingui/react/macro';
import type { HTMLProps } from 'react';

import { Link } from '#/components/Link.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';
import { useSearchStateStore } from '#/store/useSearchStore.js';

export function ClubTypeTab(props: HTMLProps<HTMLDivElement>) {
    const { t } = useLingui();
    const { clubType, searchKeyword, source, searchType } = useSearchStateStore();

    if (searchType !== SearchType.Clubs) return null;

    return (
        <FilterChips
            {...props}
            className={cn('px-4 pb-1.5 pt-3', props.className)}
            role="navigation"
            aria-label={t`Tabs`}
        >
            {getEnumAsArray(ClubType).map(({ value }, index) => (
                <FilterChip
                    key={index}
                    component={Link}
                    href={resolveSearchUrl(searchKeyword, searchType, source, value)}
                    replace
                    selected={value === clubType}
                    className="h-6 px-1.5 text-xs leading-6"
                    onClick={value === clubType ? (event) => handleTabReselect(event) : undefined}
                >
                    {{
                        [ClubType.BskyFeed]: <Trans>Bluesky</Trans>,
                        [ClubType.FarcasterChannel]: <Trans>Farcaster</Trans>,
                        [ClubType.LensGroup]: <Trans>Lens</Trans>,
                    }[value] ?? value}
                </FilterChip>
            ))}
        </FilterChips>
    );
}
