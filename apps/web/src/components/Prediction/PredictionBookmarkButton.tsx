'use client';

import BookmarkActiveIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { FireflyPlatform } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef, useState } from 'react';

import { useHasBookmarked } from '#/hooks/useHasBookmarked.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useToggleEventBookmark } from '#/hooks/useToggleEventBookmark.js';

interface Props {
    eventId: string;
    eventSlug: string;
    bookmarked?: boolean;
    queryStatus?: boolean;
    disabled?: boolean;
    className?: string;
}

export const PredictionBookmarkButton = memo<Props>(function PredictionBookmarkButton({
    disabled = false,
    eventId,
    eventSlug,
    bookmarked: propBookmarked,
    queryStatus = false,
    className,
}) {
    const isLogin = useIsLoginFirefly();
    const hasProp = propBookmarked !== undefined;

    const [optimistic, setOptimistic] = useState<boolean | null>(null);
    const prevPropRef = useRef(propBookmarked);
    useEffect(() => {
        if (prevPropRef.current !== propBookmarked) {
            prevPropRef.current = propBookmarked;
            setOptimistic(null);
        }
    }, [propBookmarked]);

    const { data, isPending: queryLoading } = useHasBookmarked(
        FireflyPlatform.BetsPMEvent,
        eventId,
        undefined,
        hasProp || !queryStatus,
    );

    const bookmarked = optimistic ?? propBookmarked ?? data ?? false;

    const mutation = useToggleEventBookmark();
    const onToggle = useCallback(() => {
        if (!eventId || mutation.isPending) return;
        const toggled = !bookmarked;
        setOptimistic(toggled);
        mutation.mutate(
            { eventId, eventSlug, hasBookmarked: bookmarked },
            {
                onError: () => setOptimistic(null),
            },
        );
    }, [mutation, eventId, eventSlug, bookmarked]);

    if (!isLogin) return null;

    const isLoading = queryStatus && !hasProp && queryLoading;

    return (
        <Tooltip
            disabled={disabled}
            placement="top"
            content={bookmarked ? <Trans>Remove from Bookmarks</Trans> : <Trans>Bookmark</Trans>}
        >
            <ClickableButton
                disabled={disabled || isLoading}
                className={classNames(
                    'inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-warn/[.20] hover:text-warn',
                    className,
                )}
                data-prevent-progress
                aria-label="Bookmark"
                onClick={onToggle}
                loading={isLoading}
                onlyLoading
            >
                {bookmarked ? (
                    <BookmarkActiveIcon width={20} height={20} className="text-warn" />
                ) : (
                    <BookmarkIcon width={20} height={20} className="text-second" />
                )}
            </ClickableButton>
        </Tooltip>
    );
});
