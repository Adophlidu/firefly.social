'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { PREFERS_DARK_QUERY } from '@dimensiondev/utils/resolveIsDarkMode';
import { memo, type SVGAttributes, useState } from 'react';

export const TraderAvatar = memo(function TraderAvatar(props: SVGAttributes<SVGImageElement>) {
    const [failed, setFailed] = useState(false);
    const isDarkMode = useMediaQuery(PREFERS_DARK_QUERY);
    const fallbackUrl = isDarkMode ? '/image/firefly-dark-avatar.png' : '/image/firefly-light-avatar.png';
    const avatar = failed ? fallbackUrl : props.href || fallbackUrl;

    useUpdateEffect(() => {
        setFailed(false);
    }, [props.href]);

    return <image {...props} href={avatar} onError={() => setFailed(true)} />;
});
