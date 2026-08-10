'use client';

import { RemoveButton } from '@dimensiondev/ui/RemoveButton';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- RemoveButton wraps an IconButton that wraps a Tooltip, so it
// has to originate in a client component rather than directly in the (server) buttons page.
export const RemoveButtonDemo = memo(function RemoveButtonDemo() {
    return <RemoveButton tooltip="Remove" />;
});
