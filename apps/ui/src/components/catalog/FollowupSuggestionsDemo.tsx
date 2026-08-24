'use client';

import { FollowupSuggestions } from '@dimensiondev/ui/FollowupSuggestions';
import { memo, useState } from 'react';

const SUGGESTIONS = ['Lens 生态发展', '去中心化社交协议对比', '请提供需要修改的具体文本'];

function noop() {
    return;
}

export const FollowupSuggestionsDemo = memo(function FollowupSuggestionsDemo() {
    const [selected, setSelected] = useState<string | null>(null);

    return (
        <div className="flex w-full max-w-md flex-col gap-3">
            <FollowupSuggestions suggestions={SUGGESTIONS} onSelect={setSelected} />
            <p className="text-sm text-second">{selected ? `Selected: ${selected}` : 'No chip clicked yet.'}</p>
        </div>
    );
});

export const FollowupSuggestionsEmptyDemo = memo(function FollowupSuggestionsEmptyDemo() {
    return (
        <div className="flex w-full max-w-md flex-col gap-3">
            <FollowupSuggestions suggestions={[]} onSelect={noop} />
            <p className="text-sm text-second">Empty list — the component renders nothing above.</p>
        </div>
    );
});
