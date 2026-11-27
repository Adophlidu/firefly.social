'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { PREFERS_DARK_QUERY } from '@dimensiondev/utils/resolveIsDarkMode';
import { memo, type SVGAttributes, useState } from 'react';

import { FALLBACK_AVATAR_DARK, FALLBACK_AVATAR_LIGHT } from '#/fallbackImages.js';

export const TraderAvatar = memo(function TraderAvatar(props: SVGAttributes<SVGImageElement>) {
    const [failed, setFailed] = useState(false);
    const isDarkMode = useMediaQuery(PREFERS_DARK_QUERY);
    const fallbackUrl = isDarkMode ? FALLBACK_AVATAR_DARK : FALLBACK_AVATAR_LIGHT;
    const avatar = failed ? fallbackUrl : props.href || fallbackUrl;

    useUpdateEffect(() => {
        setFailed(false);
    }, [props.href]);

    return <image {...props} href={avatar} onError={() => setFailed(true)} />;
});
