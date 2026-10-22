'use client';

import { UnderlineTabs, type UnderlineTabsProps } from '@dimensiondev/ui/UnderlineTabs';

import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';

export function SourceTabs(props: Omit<UnderlineTabsProps, 'isStickyOffset'>) {
    const isStickyOffset = IS_APPLE && IS_SAFARI;
    return <UnderlineTabs {...props} isStickyOffset={isStickyOffset} />;
}
