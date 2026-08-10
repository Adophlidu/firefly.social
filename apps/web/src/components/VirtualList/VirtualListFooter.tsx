'use client';

import {
    VirtualListFooter as GenericVirtualListFooter,
    type VirtualListFooterProps,
} from '@dimensiondev/ui/VirtualListFooter';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export type { VirtualListFooterProps };

export const VirtualListFooter = memo<VirtualListFooterProps>(function VirtualListFooter({ context }) {
    return (
        <GenericVirtualListFooter
            context={{
                itemsRendered: false,
                ...context,
                footerText: context?.footerText ?? <Trans>You&#39;ve hit rock bottom.</Trans>,
            }}
        />
    );
});
