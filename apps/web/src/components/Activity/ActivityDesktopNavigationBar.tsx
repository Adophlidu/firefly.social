'use client';

import { PageRoute } from '@dimensiondev/enums';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import type { PropsWithChildren } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

export function ActivityDesktopNavigationBar({ children }: PropsWithChildren) {
    const comeback = useComeBack(PageRoute.Events);
    return (
        <div className="sticky top-0 z-40 flex items-center border-b border-line bg-primaryBottom px-4 py-[18px]">
            <BackButton className="-m-1.5 mr-[26px]" onClick={comeback} />
            <TextOverflowTooltip content={children}>
                <h2 className="max-w-[calc(100%-24px-32px)] truncate text-xl font-black leading-6">{children}</h2>
            </TextOverflowTooltip>
        </div>
    );
}
