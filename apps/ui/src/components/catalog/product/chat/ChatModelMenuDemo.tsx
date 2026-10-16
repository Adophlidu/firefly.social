'use client';

import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { ScaleIcon } from '@dimensiondev/icons/ScaleIcon';
import { ChatModelMenu } from '@dimensiondev/ui/ChatModelMenu';
import { memo, useState } from 'react';

const OPTIONS = [
    { id: 'terra', label: 'Smart', description: 'Most capable', icon: <LightbulbIcon width={16} height={16} /> },
    { id: 'luna', label: 'Balanced', description: 'Speed and quality', icon: <ScaleIcon width={16} height={16} /> },
    { id: 'flash', label: 'Flash', description: 'Fastest responses', icon: <LightningIcon width={16} height={16} /> },
] as const;

export const ChatModelMenuDemo = memo(function ChatModelMenuDemo() {
    const [selectedId, setSelectedId] = useState<string>('terra');

    return (
        <div className="w-max [&>div]:static [&>div]:m-0">
            <ChatModelMenu options={OPTIONS} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
    );
});
