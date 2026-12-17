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

    // Reserve the 54px mobile header slot before hydration so sticky sibling tabs pinned under
    // --mobile-header-offset do not leave an open gap above them (or jump down 54px on mount).
    if (!mounted) return <div aria-hidden className="h-[54px] w-full shrink-0 bg-primaryBottom md:hidden" />;

    return isMedium ? null : <NavigatorBarForMobile {...props} />;
}
