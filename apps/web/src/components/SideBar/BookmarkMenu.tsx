'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { useDefaultBookmarkUrl } from '#/hooks/useDefaultBookmarkUrl.js';

interface BookmarkMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

export const BookmarkMenu = memo<BookmarkMenuProps>(function BookmarkMenu({ isSelected, collapsed, size = 20 }) {
    const bookmarkUrl = useDefaultBookmarkUrl();

    return (
        <BaseMenuItem
            href={bookmarkUrl}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Bookmarks</Trans>}
            icon={<MenuIcon name="bookmarks" SelectedIcon={BookmarkIcon} isSelected={isSelected} size={size} />}
            LinkComponent={Link}
        />
    );
});
