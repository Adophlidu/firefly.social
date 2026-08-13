'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';

import { ComposeButtonForMobile } from '#/components/ComposeButton/ComposeButtonForMobile.js';

export function ComposeButton() {
    const isMedium = useIsMedium();
    const mounted = useMounted();
    if (!mounted) return null;
    return isMedium ? null : <ComposeButtonForMobile />;
}
