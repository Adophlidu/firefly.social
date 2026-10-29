'use client';

import type { PageRoute } from '@dimensiondev/enums';
import { DetailPageHeader, type DetailPageHeaderProps } from '@dimensiondev/ui/DetailPageHeader';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

/** For header actions that are not an IconButton (MoreActionMenu, ShareAction): the same md box and hover. */
export const DETAIL_HEADER_ACTION_CLASS_NAME =
    'size-8 justify-center rounded-lg text-main transition-colors hover:bg-lightBg hover:text-main active:scale-100 active:bg-lightBg';

interface DetailHeaderProps extends Omit<DetailPageHeaderProps, 'onBack'> {
    /** Where the back arrow goes when there is no history to pop. */
    fallbackRoute?: PageRoute;
}

/** DetailPageHeader with the app's back navigation wired in. */
export const DetailHeader = memo(function DetailHeader({ fallbackRoute, ...props }: DetailHeaderProps) {
    const comeback = useComeBack(fallbackRoute);
    return <DetailPageHeader onBack={comeback} {...props} />;
});
