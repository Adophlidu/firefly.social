'use client';

import { ChatModelMenu } from '@dimensiondev/ui/ChatModelMenu';
import { BoltIcon, LightBulbIcon, ScaleIcon } from '@heroicons/react/24/outline';
import { memo, useState } from 'react';

const OPTIONS = [
    { id: 'terra', label: 'Smart', description: 'Most capable', icon: <LightBulbIcon width={16} height={16} /> },
    { id: 'luna', label: 'Balanced', description: 'Speed and quality', icon: <ScaleIcon width={16} height={16} /> },
    { id: 'flash', label: 'Flash', description: 'Fastest responses', icon: <BoltIcon width={16} height={16} /> },
] as const;

export const ChatModelMenuDemo = memo(function ChatModelMenuDemo() {
    const [selectedId, setSelectedId] = useState<string>('terra');

    return (
        <div className="w-full max-w-xs pt-44">
            <div className="relative pb-4">
                <ChatModelMenu options={OPTIONS} selectedId={selectedId} onSelect={setSelectedId} />
            </div>
        </div>
    );
});
