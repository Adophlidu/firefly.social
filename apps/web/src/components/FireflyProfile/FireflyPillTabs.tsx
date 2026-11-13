'use client';

import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import type { ReactNode } from 'react';

/** The pill switcher under a Firefly profile tab (Tabs `filled`: the selected pill is solid). */
export function FireflyPillTabs<T extends string>({
    value,
    onChange,
    options,
    actions,
}: {
    value: T;
    onChange: (value: T) => void;
    options: Array<{ value: T; label: ReactNode }>;
    /** Controls on the right of the pills, such as a filter button. */
    actions?: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-2 px-6 pb-1 pt-4">
            <Tabs<T> value={value} onChange={onChange} variant="filled">
                {options.map((option) => (
                    <Tab key={option.value} value={option.value}>
                        {option.label}
                    </Tab>
                ))}
            </Tabs>
            {/* Pulled out so a 40px icon button keeps the 36px row and its glyph lines up with the gutter. */}
            {actions ? <div className="-my-0.5 -mr-2 flex shrink-0 items-center">{actions}</div> : null}
        </div>
    );
}
