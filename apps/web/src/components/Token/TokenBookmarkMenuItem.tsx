'use client';

import BookmarkActiveIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useToggleTokenBookmark } from '#/hooks/useToggleTokenBookmark.js';
import type { BookmarkTokenOptions } from '#/providers/types/Bookmark.js';

interface TokenBookmarkMenuItemProps {
    token: BookmarkTokenOptions;
    /** Set when the caller already knows the bookmark state (e.g. bookmark list rows). */
    bookmarked?: boolean;
    onClick?: () => void;
}

export const TokenBookmarkMenuItem = memo<TokenBookmarkMenuItemProps>(function TokenBookmarkMenuItem({
    token,
    bookmarked: propBookmarked,
    onClick,
}) {
    const { bookmarked, isPending, toggleBookmark } = useToggleTokenBookmark(token, propBookmarked);

    return (
        <MenuButton
            onClick={() => {
                toggleBookmark();
                onClick?.();
            }}
        >
            {isPending ? (
                <LoadingIcon size={18} />
            ) : bookmarked ? (
                <BookmarkActiveIcon width={18} height={18} className="text-warn" />
            ) : (
                <BookmarkIcon width={18} height={18} />
            )}
            <span className="font-bold leading-[22px] text-main">
                {bookmarked ? <Trans>Remove from Bookmarks</Trans> : <Trans>Bookmark</Trans>}
            </span>
        </MenuButton>
    );
});
