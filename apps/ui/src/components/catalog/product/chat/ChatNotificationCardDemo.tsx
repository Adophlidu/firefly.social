'use client';

import { ChatNotificationCard } from '@dimensiondev/ui/ChatNotificationCard';
import { memo } from 'react';

const Icon = <div className="size-7 rounded-lg bg-link" />;

export const ChatNotificationCardDemo = memo(function ChatNotificationCardDemo() {
    return (
        <div className="flex w-full max-w-md flex-col gap-3">
            <ChatNotificationCard
                icon={Icon}
                title="数字确认"
                body="收到，123123 😀"
                dismissLabel="Close"
                onOpen={() => undefined}
                onClose={() => undefined}
            />
            <ChatNotificationCard
                icon={Icon}
                title="Refactor the auth middleware"
                body="Done — moved the token check into a shared guard, added tests for the expired and missing cases, and updated the three call sites."
                dismissLabel="Close"
                onOpen={() => undefined}
                onClose={() => undefined}
            />
            <ChatNotificationCard
                title="New chat"
                body="A card with no icon slot."
                dismissLabel="Close"
                onOpen={() => undefined}
                onClose={() => undefined}
            />
        </div>
    );
});
