'use client';

import { VirtualListFooterBottomText as GenericVirtualListFooterBottomText } from '@dimensiondev/ui/VirtualListFooterBottomText';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

export function VirtualListFooterBottomText({ text }: { text?: ReactNode }) {
    return <GenericVirtualListFooterBottomText text={text ?? <Trans>You&#39;ve hit rock bottom.</Trans>} />;
}
