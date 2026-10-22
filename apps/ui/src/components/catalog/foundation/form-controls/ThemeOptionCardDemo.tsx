'use client';

import { ThemeOptionCard, type ThemeOptionVariant } from '@dimensiondev/ui/ThemeOptionCard';
import { memo, useState } from 'react';

const OPTIONS: Array<{ variant: ThemeOptionVariant; label: string }> = [
    { variant: 'system', label: 'Follow System' },
    { variant: 'light', label: 'Light Mode' },
    { variant: 'dark', label: 'Dark Mode' },
];

export const ThemeOptionCardDemo = memo(function ThemeOptionCardDemo() {
    const [selected, setSelected] = useState<ThemeOptionVariant>('dark');
    return (
        <div role="radiogroup" className="grid w-[480px] max-w-full grid-cols-3 gap-3 sm:gap-4">
            {OPTIONS.map((option) => (
                <ThemeOptionCard
                    key={option.variant}
                    variant={option.variant}
                    label={option.label}
                    selected={selected === option.variant}
                    onClick={() => setSelected(option.variant)}
                />
            ))}
        </div>
    );
});
