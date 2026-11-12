'use client';

import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import type { ReactNode } from 'react';

/** The pill switcher under a Firefly profile tab (Tabs `subtle`, per the tabs guideline). */
export function FireflyPillTabs<T extends string>({
    value,
    onChange,
    options,
}: {
    value: T;
    onChange: (value: T) => void;
    options: Array<{ value: T; label: ReactNode }>;
}) {
    return (
        <div className="px-6 pb-1 pt-3">
            <Tabs<T> value={value} onChange={onChange} variant="subtle">
                {options.map((option) => (
                    <Tab key={option.value} value={option.value}>
                        {option.label}
                    </Tab>
                ))}
            </Tabs>
        </div>
    );
}
