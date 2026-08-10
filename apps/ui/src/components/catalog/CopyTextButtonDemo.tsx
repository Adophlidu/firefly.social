'use client';

import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- CopyTextButton wraps its trigger in a Tooltip, so it has to
// originate in a client component rather than directly in the (server) buttons page.
export const CopyTextButtonDemo = memo(function CopyTextButtonDemo() {
    return <CopyTextButton text="0x1234...abcd" copyTooltip="Copy" copiedTooltip="Copied" />;
});
