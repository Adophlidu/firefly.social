'use client';

import { ResponsiveModal } from '@dimensiondev/ui/ResponsiveModal';
import { memo, useState } from 'react';

export const ResponsiveModalDemo = memo(function ResponsiveModalDemo() {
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
            <ResponsiveModal
                open={open}
                onClose={() => setOpen(false)}
                title="Send a tip"
                size="md"
                enableClose
                sheetClassName="!pt-5"
                sheetTitleClassName="px-1 pb-4 pt-2"
                sheetBodyClassName="px-3 pb-3"
            >
                <div className="text-sm text-second">
                    Desktop uses a titled Modal with close. Narrow viewports open a BottomSheet with a drag handle and
                    no close control.
                </div>
            </ResponsiveModal>
        </>
    );
});
