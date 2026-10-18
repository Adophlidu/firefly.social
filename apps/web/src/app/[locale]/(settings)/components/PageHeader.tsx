'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { cn } from '@dimensiondev/utils/cn';
import type { PropsWithChildren } from 'react';

import { Headline } from '#/app/[locale]/(settings)/components/Headline.js';
import { useComeBack } from '#/hooks/useComeback.js';

type PageHeaderProps = PropsWithChildren<{
    enableBack?: boolean;
    hideHeadInMobile?: boolean;
}>;

export function PageHeader({ enableBack, hideHeadInMobile, children }: PageHeaderProps) {
    const comeback = useComeBack(PageRoute.Settings);
    const isLarge = useIsLarge('max');
    const showBack = enableBack || isLarge;

    return (
        <header
            className={cn(
                'sticky top-0 z-10 w-full bg-primaryBottom pb-3 pt-6',
                showBack ? 'flex items-center gap-6' : '',
            )}
        >
            {showBack ? <ArrowLeftIcon onClick={comeback} className="cursor-pointer" width={24} height={24} /> : null}
            <Headline hideInMobile={hideHeadInMobile}>{children}</Headline>
        </header>
    );
}
