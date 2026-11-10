'use client';

import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { memo, useState } from 'react';

export const BottomSheetDemo = memo(function BottomSheetDemo() {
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
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <div className="flex flex-col gap-2 p-2 pt-4 text-sm">
                    <p className="font-medium">Select an option</p>
                    <p className="text-second">Sheet content scrolls independently of the page.</p>
                </div>
            </BottomSheet>
        </>
    );
});
