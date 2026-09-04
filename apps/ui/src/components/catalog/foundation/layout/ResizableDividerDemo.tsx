'use client';

import { ResizableDivider } from '@dimensiondev/ui/ResizableDivider';
import { memo, useCallback, useState } from 'react';

const MIN_PANEL_WIDTH = 80;
const INITIAL_LEFT_WIDTH = 240;

export const ResizableDividerDemo = memo(function ResizableDividerDemo() {
    const [leftWidth, setLeftWidth] = useState(INITIAL_LEFT_WIDTH);

    const handleResize = useCallback((delta: number) => {
        setLeftWidth((width) => Math.max(MIN_PANEL_WIDTH, width + delta));
    }, []);

    return (
        <div className="flex h-40 w-full overflow-hidden rounded-lg border border-secondaryLine">
            <div
                className="flex items-center justify-center bg-lightBg text-sm text-second"
                style={{ width: leftWidth }}
            >
                Left
            </div>
            <ResizableDivider onResize={handleResize} />
            <div className="flex min-w-0 flex-1 items-center justify-center bg-primaryBottom text-sm text-second">
                Right
            </div>
        </div>
    );
});
