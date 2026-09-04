'use client';

import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { memo, useState } from 'react';

export const ClickableAreaDemo = memo(function ClickableAreaDemo() {
    const [parentClicks, setParentClicks] = useState(0);
    const [innerClicks, setInnerClicks] = useState(0);

    return (
        <div
            className="cursor-pointer rounded-lg border border-secondaryLine p-4"
            onClick={() => setParentClicks((n) => n + 1)}
        >
            <p className="text-sm">Parent clicks: {parentClicks}</p>
            <ClickableArea
                className="mt-2 cursor-pointer rounded-md border border-secondaryLine bg-lightBg px-3 py-2 text-sm"
                onClick={() => setInnerClicks((n) => n + 1)}
            >
                Inner clicks: {innerClicks} (does not increment parent)
            </ClickableArea>
        </div>
    );
});
