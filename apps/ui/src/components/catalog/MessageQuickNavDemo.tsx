'use client';

import { MessageQuickNav } from '@dimensiondev/ui/MessageQuickNav';
import { memo, useState } from 'react';

const TURNS = [
    { id: '1', text: 'What is Firefly?' },
    { id: '2', text: 'How do prediction markets work?' },
    { id: '3', text: 'Show me trending tokens' },
    { id: '4', text: 'Explain perpetual futures' },
    { id: '5', text: 'What is a farcaster frame?' },
    { id: '6', text: 'How do I swap on Firefly?' },
];

export const MessageQuickNavDemo = memo(function MessageQuickNavDemo() {
    const [activeIndex, setActiveIndex] = useState(2);

    return (
        <div className="relative h-72 w-full min-w-[620px]">
            <p className="text-second pr-12 text-sm">Hover the tick rail on the right to expand the jump list.</p>
            <MessageQuickNav turns={TURNS} activeIndex={activeIndex} onJump={setActiveIndex} />
        </div>
    );
});
