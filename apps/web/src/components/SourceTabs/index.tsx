'use client';

import { SourceTabsBar, type SourceTabsBarProps } from '@dimensiondev/ui/SourceTabsBar';

import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';

export function SourceTabs(props: Omit<SourceTabsBarProps, 'isStickyOffset'>) {
    const isStickyOffset = IS_APPLE && IS_SAFARI;
    return <SourceTabsBar {...props} isStickyOffset={isStickyOffset} />;
}
