'use client';

import BookmarkSelectedIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { BOOKMARK_SOURCES, DEFAULT_BOOKMARK_SOURCE } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { resolveBookmarkUrl } from '#/helpers/resolveBookmarkUrl.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';

interface BookmarkMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

export const BookmarkMenu = memo<BookmarkMenuProps>(function BookmarkMenu({ isSelected, collapsed, size = 20 }) {
    const allProfiles = useCurrentProfilesAll();
    const bookmarkUrl = useMemo(() => {
        const expectedSource = BOOKMARK_SOURCES.find((source) => {
            switch (source) {
                case Source.Farcaster:
                case Source.Bsky:
                case Source.Lens:
                    return !!allProfiles[source]?.profileId;
                case Source.Article:
                case Source.Tokens:
                case Source.Prediction:
                case Source.DAOs:
                    return true;
                default:
                    safeUnreachable(source);
                    return false;
            }
        });

        return resolveBookmarkUrl(expectedSource || DEFAULT_BOOKMARK_SOURCE);
    }, [allProfiles]);

    return (
        <BaseMenuItem
            href={bookmarkUrl}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Bookmarks</Trans>}
            icon={
                <span className="relative flex size-5 items-center justify-center">
                    <BookmarkIcon
                        width={20}
                        height={20}
                        className={isSelected ? 'hidden' : 'block group-hover:hidden'}
                    />
                    <BookmarkSelectedIcon
                        width={20}
                        height={20}
                        className={isSelected ? 'block' : 'hidden group-hover:block'}
                    />
                </span>
            }
            LinkComponent={Link}
        />
    );
});
