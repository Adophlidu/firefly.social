'use client';

import { MessageActions } from '@dimensiondev/ui/MessageActions';
import { memo } from 'react';

function noop() {
    return;
}

const DISLIKE_REASONS = [
    'Not factually correct',
    "Didn't follow instructions",
    "Refused when it shouldn't have",
    'Being lazy',
    "Don't like the style",
] as const;

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- MessageActions wraps its trigger in a Tooltip, so it has to
// originate in a client component rather than directly in the (server) buttons page.
export const MessageActionsDemo = memo(function MessageActionsDemo() {
    return (
        <MessageActions
            text="Hello from Firefly chat"
            copyLabel="Copy"
            copiedLabel="Copied"
            shareLabel="Share"
            reloadLabel="Reload"
            likeLabel="Good response"
            dislikeLabel="Bad response"
            dislikeReasons={DISLIKE_REASONS}
            dislikeCommentPlaceholder="Tell us more"
            onShare={noop}
            onReload={noop}
            onFeedback={noop}
            onFeedbackComment={noop}
        />
    );
});
