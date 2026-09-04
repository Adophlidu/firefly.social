'use client';

import { Popover } from '@dimensiondev/ui/Popover';
import { memo, useState } from 'react';

export const PopoverDemo = memo(function PopoverDemo() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <Popover open={open} onClose={() => setOpen(false)}>
                <div className="flex flex-col gap-2 p-2 pt-4 text-sm">
                    <p className="font-medium">Select an option</p>
                    <p className="text-second">Sheet content scrolls independently of the page.</p>
                </div>
            </Popover>
        </>
    );
});
