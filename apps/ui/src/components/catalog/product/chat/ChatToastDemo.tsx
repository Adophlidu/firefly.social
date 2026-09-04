'use client';

import { ChatToast } from '@dimensiondev/ui/ChatToast';
import { memo, useState } from 'react';

export const ChatToastDemo = memo(function ChatToastDemo() {
    const [isDismissibleVisible, setIsDismissibleVisible] = useState(true);

    return (
        <div className="flex w-full max-w-md flex-col gap-2">
            <ChatToast type="success" message="Session compacted." dismissLabel="Dismiss" onClose={() => undefined} />
            <ChatToast type="info" message="Share is coming soon." dismissLabel="Dismiss" onClose={() => undefined} />
            <ChatToast
                type="error"
                message="Failed to clear session."
                dismissLabel="Dismiss"
                onClose={() => undefined}
            />
            {isDismissibleVisible ? (
                <ChatToast
                    type="success"
                    message="Tap dismiss to hide this toast."
                    dismissLabel="Dismiss"
                    onClose={() => setIsDismissibleVisible(false)}
                />
            ) : (
                <button
                    type="button"
                    className="rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                    onClick={() => setIsDismissibleVisible(true)}
                >
                    Show toast
                </button>
            )}
        </div>
    );
});
