'use client';

import BookmarkActiveIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { ClickableArea, type ClickableAreaProps } from '@dimensiondev/ui/ClickableArea';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useToggleTokenBookmark } from '#/hooks/useToggleTokenBookmark.js';
import type { BookmarkTokenOptions } from '#/providers/types/Bookmark.js';

interface Props extends ClickableAreaProps, BookmarkTokenOptions {
    bookmarked?: boolean;
}

export const TokenBookmarkButton = memo<Props>(function TokenBookmarkButton({
    disabled = false,
    coinId,
    chainId,
    address,
    bookmarked: propBookmarked,
    className,
    ...props
}) {
    const isLogin = useIsLogin();

    const { bookmarked, isPending, toggleBookmark } = useToggleTokenBookmark(
        { coinId, chainId, address },
        propBookmarked,
    );
    const content = bookmarked ? <Trans>Remove from Bookmarks</Trans> : <Trans>Bookmark</Trans>;

    if (!isLogin) return null;

    return (
        <ClickableArea
            className={classNames('flex cursor-pointer items-center space-x-1 text-second md:space-x-2', {
                'cursor-not-allowed opacity-50': disabled,
            })}
            {...props}
        >
            <Tooltip disabled={disabled} placement="top" content={content}>
                <motion.button
                    disabled={disabled}
                    whileTap={{ scale: 0.9 }}
                    className="inline-flex size-5 items-center justify-center rounded-full hover:bg-warn/[.20] hover:text-warn"
                    aria-label="Bookmark"
                    onClick={toggleBookmark}
                >
                    {isPending ? (
                        <LoadingIcon width={20} height={20} />
                    ) : bookmarked ? (
                        <BookmarkActiveIcon width={20} height={20} className="text-warn" />
                    ) : (
                        <BookmarkIcon width={20} height={20} />
                    )}
                </motion.button>
            </Tooltip>
        </ClickableArea>
    );
});
