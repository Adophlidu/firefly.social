'use client';

import BookmarkActiveIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { nFormatter } from '#/helpers/formatCommentCounts.js';

interface BookmarkProps {
    count?: number;
    disabled?: boolean;
    hasBookmarked?: boolean;
    hiddenCount?: boolean;
    loading?: boolean;
    onClick: () => void;
}

export const Bookmark = memo<BookmarkProps>(function Bookmark({
    count = 0,
    disabled = false,
    hasBookmarked,
    hiddenCount = false,
    loading = false,
    onClick,
}) {
    const content = hasBookmarked ? <Trans>Remove from Bookmarks</Trans> : <Trans>Bookmark</Trans>;

    const isDisabled = disabled || loading;
    return (
        <ClickableArea
            className={classNames('flex cursor-pointer items-center space-x-1 text-second md:space-x-2', {
                'cursor-not-allowed opacity-50': isDisabled,
            })}
            onClick={isDisabled ? undefined : onClick}
        >
            <Tooltip disabled={isDisabled} placement="top" content={content}>
                <motion.button
                    disabled={isDisabled}
                    whileTap={{ scale: 0.9 }}
                    className="inline-flex size-7 items-center justify-center rounded-full hover:bg-warn/[.20] hover:text-warn"
                    aria-label="Bookmark"
                >
                    {loading ? (
                        <LoadingIcon width={20} height={20} />
                    ) : hasBookmarked ? (
                        <BookmarkActiveIcon width={20} height={20} className="text-warn" />
                    ) : (
                        <BookmarkIcon width={20} height={20} />
                    )}
                </motion.button>
            </Tooltip>
            {!hiddenCount && count ? <span className="text-xs font-medium text-main">{nFormatter(count)}</span> : null}
        </ClickableArea>
    );
});
