'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';

import { NavigatorBarForMobile } from '#/components/NavigatorBar/NavigatorBarForMobile.js';

interface NavigatorBarProps {
    enableSearch?: boolean;
    enableFixedBack?: boolean;
}

export function NavigatorBar(props: NavigatorBarProps) {
    const isMedium = useIsMedium();
    const mounted = useMounted();

    if (!mounted) return null;

    return isMedium ? null : <NavigatorBarForMobile {...props} />;
}
