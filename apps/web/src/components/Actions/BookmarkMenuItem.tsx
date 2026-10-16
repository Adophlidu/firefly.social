'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface BookmarkMenuItemProps {
    hasBookmarked?: boolean;
    loading?: boolean;
    onClick: () => void;
}

export const BookmarkMenuItem = memo<BookmarkMenuItemProps>(function BookmarkMenuItem({ hasBookmarked, onClick }) {
    return (
        <MenuButton onClick={onClick}>
            {hasBookmarked ? (
                <BookmarkIcon variant="filled" width={18} height={18} className="text-warn" />
            ) : (
                <BookmarkIcon width={18} height={18} />
            )}
            <span className="font-bold leading-[22px] text-main">
                <Trans>Bookmark</Trans>
            </span>
        </MenuButton>
    );
});
