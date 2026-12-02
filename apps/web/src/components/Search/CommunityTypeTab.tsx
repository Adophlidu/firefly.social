'use client';

import { ClubType, SearchType } from '@dimensiondev/enums';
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
        <nav {...props} className={cn('flex gap-x-2 space-x-2 px-4 pb-1.5 pt-3', props.className)} aria-label={t`Tabs`}>
            {getEnumAsArray(ClubType).map(({ value }, index) => (
                <Link
                    key={index}
                    href={resolveSearchUrl(searchKeyword, searchType, source, value)}
                    replace
                    className={cn(
                        'flex h-6 cursor-pointer list-none justify-center rounded-md px-1.5 text-xs leading-6 lg:flex-initial lg:justify-start',
                        value === clubType
                            ? 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main'
                            : 'bg-thirdMain text-second hover:text-highlight',
                    )}
                    aria-current={value === clubType ? 'page' : undefined}
                    onClick={value === clubType ? (event) => handleTabReselect(event) : undefined}
                >
                    {{
                        [ClubType.BskyFeed]: <Trans>Bluesky</Trans>,
                        [ClubType.FarcasterChannel]: <Trans>Farcaster</Trans>,
                        [ClubType.LensGroup]: <Trans>Lens</Trans>,
                    }[value] ?? value}
                </Link>
            ))}
        </nav>
    );
}
