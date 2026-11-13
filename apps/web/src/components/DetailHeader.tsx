'use client';

import type { PageRoute } from '@dimensiondev/enums';
import { DetailPageHeader, type DetailPageHeaderProps } from '@dimensiondev/ui/DetailPageHeader';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

/** For header actions that are not an IconButton (MoreActionMenu, ShareAction): the same md box and hover. */
export const DETAIL_HEADER_ACTION_CLASS_NAME =
    'size-8 justify-center rounded-lg text-main transition-colors hover:bg-lightBg hover:text-main active:scale-100 active:bg-lightBg';

/** The same box for menus that default to a filled button (the More menus): ghost, background on hover only. */
export const DETAIL_HEADER_GHOST_ACTION_CLASS_NAME = cn(
    'bg-transparent dark:bg-transparent',
    DETAIL_HEADER_ACTION_CLASS_NAME,
);

interface DetailHeaderProps extends Omit<DetailPageHeaderProps, 'onBack'> {
    /** Where the back arrow goes when there is no history to pop. */
    fallbackRoute?: PageRoute;
}

/** DetailPageHeader with the app's back navigation wired in. */
export const DetailHeader = memo(function DetailHeader({ fallbackRoute, ...props }: DetailHeaderProps) {
    const comeback = useComeBack(fallbackRoute);
    return <DetailPageHeader onBack={comeback} {...props} />;
});
