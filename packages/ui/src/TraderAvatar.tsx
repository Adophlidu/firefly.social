'use client';

import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { memo, type SVGAttributes, useState } from 'react';

import { FALLBACK_AVATAR_DARK, FALLBACK_AVATAR_LIGHT } from '#/fallbackImages.js';
import { useDocumentDarkMode } from '#/useDocumentDarkMode.js';

export const TraderAvatar = memo(function TraderAvatar(props: SVGAttributes<SVGImageElement>) {
    const [failed, setFailed] = useState(false);
    const isDarkMode = useDocumentDarkMode();
    const fallbackUrl = isDarkMode ? FALLBACK_AVATAR_DARK : FALLBACK_AVATAR_LIGHT;
    const avatar = failed ? fallbackUrl : props.href || fallbackUrl;

    useUpdateEffect(() => {
        setFailed(false);
    }, [props.href]);

    return <image {...props} href={avatar} onError={() => setFailed(true)} />;
});
