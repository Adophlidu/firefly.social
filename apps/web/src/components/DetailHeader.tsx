'use client';

import type { PageRoute } from '@dimensiondev/enums';
import { DetailPageHeader, type DetailPageHeaderProps } from '@dimensiondev/ui/DetailPageHeader';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

/** For header actions that are not an IconButton (MoreActionMenu, ShareAction): the same lg (36px) box and hover. */
export const DETAIL_HEADER_ACTION_CLASS_NAME =
    'size-9 justify-center rounded-lg text-main transition-colors hover:bg-lightBg hover:text-main active:scale-100 active:bg-lightBg';

/** The same box for menus that default to a filled button (the More menus): ghost, background on hover only. */
export const DETAIL_HEADER_GHOST_ACTION_CLASS_NAME = cn(
    // dark:bg-transparent outranks hover:bg-lightBg, so dark mode restates the hover background.
    'bg-transparent dark:bg-transparent dark:hover:bg-lightBg dark:active:bg-lightBg',
    DETAIL_HEADER_ACTION_CLASS_NAME,
);

interface DetailHeaderProps extends Omit<DetailPageHeaderProps, 'onBack'> {
    /** Where the back arrow goes when there is no history to pop. */
    fallbackRoute?: PageRoute;
    /**
     * When false, hide the back arrow. Use with `leading` for top-level destinations (own profile)
     * that open the mobile sidebar instead. Default true.
     */
    enableBack?: boolean;
}

/** DetailPageHeader with the app's back navigation wired in. */
export const DetailHeader = memo(function DetailHeader({
    fallbackRoute,
    enableBack = true,
    leading,
    ...props
}: DetailHeaderProps) {
    const comeback = useComeBack(fallbackRoute);
    return <DetailPageHeader onBack={enableBack && !leading ? comeback : undefined} leading={leading} {...props} />;
});
