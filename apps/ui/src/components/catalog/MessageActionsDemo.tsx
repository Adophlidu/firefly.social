'use client';

import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- MessageActions wraps its trigger in a Tooltip, so it has to
// originate in a client component rather than directly in the (server) buttons page.
export const MessageActionsDemo = memo(function MessageActionsDemo() {
    return <MessageActions text="Hello from Firefly chat" copyLabel="Copy" copiedLabel="Copied" />;
});
