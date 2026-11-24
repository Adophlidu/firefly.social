'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { BackButton } from '@dimensiondev/ui/BackButton';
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
            {showBack ? <BackButton className="-m-1.5" onClick={comeback} /> : null}
            <Headline hideInMobile={hideHeadInMobile}>{children}</Headline>
        </header>
    );
}
