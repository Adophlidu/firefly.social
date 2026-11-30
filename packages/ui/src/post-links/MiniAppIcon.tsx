'use client';

import { GridIcon } from '@dimensiondev/icons/GridIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

export interface MiniAppIconApp {
    name: string;
    iconUrl?: string;
}

interface MiniAppIconProps {
    app: MiniAppIconApp;
    className?: string;
}

/** A Mini App's own icon, falling back to a grid glyph when it is missing or fails to load. */
export const MiniAppIcon = memo<MiniAppIconProps>(function MiniAppIcon({ app, className }) {
    const [failed, setFailed] = useState(false);
    const box = cn('bg-lightBg size-6 shrink-0 overflow-hidden rounded-md', className);

    if (!app.iconUrl || failed) {
        return (
            <span className={cn(box, 'text-second flex items-center justify-center')}>
                <GridIcon width={12} height={12} />
            </span>
        );
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            className={cn(box, 'object-cover')}
            src={app.iconUrl}
            alt={app.name}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
});
