'use client';

import { TimePicker } from '@dimensiondev/ui/TimePicker';
import { memo, useState } from 'react';

export const TimePickerDemo = memo(function TimePickerDemo() {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(() => {
        const date = new Date();
        date.setHours(11, 6, 0, 0);
        return date;
    });

    return (
        <div className="relative inline-block">
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(!open)}
            >
                {value.getHours().toString().padStart(2, '0')}:{value.getMinutes().toString().padStart(2, '0')}
            </button>
            <TimePicker open={open} onToggle={setOpen} value={value} onChange={setValue} />
        </div>
    );
});
