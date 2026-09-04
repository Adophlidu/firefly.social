'use client';

import { EventGiftIcon } from '@dimensiondev/ui/EventGiftIcon';
import { memo, useState } from 'react';

/** `playing` toggled from a button so the burst is visible without hovering. */
export const EventGiftIconDemo = memo(function EventGiftIconDemo() {
    const [playing, setPlaying] = useState(false);
    return (
        <div className="flex items-center gap-4">
            <EventGiftIcon className="size-8" playing={playing} />
            <button
                type="button"
                onClick={() => setPlaying((value) => !value)}
                className="rounded-full border border-line px-3 py-1 text-sm text-main"
            >
                {playing ? 'Stop' : 'Play'}
            </button>
        </div>
    );
});
