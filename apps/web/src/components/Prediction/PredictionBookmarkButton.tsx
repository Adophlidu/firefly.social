'use client';

import { FireflyPlatform } from '@dimensiondev/enums';
import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { IconButton, type IconButtonSize } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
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
    size?: IconButtonSize;
    className?: string;
}

export const PredictionBookmarkButton = memo<Props>(function PredictionBookmarkButton({
    disabled = false,
    eventId,
    eventSlug,
    bookmarked: propBookmarked,
    queryStatus = false,
    size,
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
        <IconButton
            icon={BookmarkIcon}
            label={bookmarked ? t`Remove from Bookmarks` : t`Bookmark`}
            size={size}
            iconProps={bookmarked ? { variant: 'filled', className: 'text-warn' } : undefined}
            tooltipProps={{ disabled }}
            disabled={disabled || isLoading}
            loading={isLoading}
            className={cn('text-second hover:text-main', className)}
            data-prevent-progress
            onClick={onToggle}
        />
    );
});
