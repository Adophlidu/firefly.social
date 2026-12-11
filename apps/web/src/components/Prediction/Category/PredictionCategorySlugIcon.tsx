'use client';

import { PlayCircleIcon } from '@dimensiondev/icons/PlayCircleIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useCallback, useState } from 'react';

import { Image } from '#/esm/Image.js';
import {
    resolveCategorySlugIcon,
    usesLocalLiveCategoryIcon,
} from '#/helpers/prediction/category/resolveCategorySlugIcon.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

interface Props {
    item: PolymarketEventSlugListData;
    size?: number;
    className?: string;
}

export const PredictionCategorySlugIcon = memo<Props>(function PredictionCategorySlugIcon({
    item,
    size = 18,
    className,
}) {
    const isDarkMode = useIsDarkMode();
    const isLocalLiveIcon = usesLocalLiveCategoryIcon(item);
    const src = isLocalLiveIcon ? undefined : resolveCategorySlugIcon(item, isDarkMode);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const loadFailed = !!src && failedSrc === src;

    const handleError = useCallback(() => {
        if (src) setFailedSrc(src);
    }, [src]);

    if (isLocalLiveIcon) {
        return <PlayCircleIcon width={size} height={size} className={cn('shrink-0 text-danger', className)} />;
    }

    if (!src || loadFailed) return null;

    return (
        <Image
            src={src}
            alt=""
            width={size}
            height={size}
            onError={handleError}
            className={cn('shrink-0 rounded-sm object-contain', className)}
        />
    );
});
