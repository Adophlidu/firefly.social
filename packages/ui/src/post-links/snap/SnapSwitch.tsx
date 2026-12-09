'use client';

import { cn } from '@dimensiondev/utils/cn';
import type { SnapAccentColor, SnapSwitchProps } from '@dimensiondev/workers-snap';
import { useId, useLayoutEffect } from 'react';

import { ACCENT_COLOR_MAP, useSnapContext } from '#/post-links/snap/SnapContext.js';

interface Props {
    props: SnapSwitchProps;
    accent: SnapAccentColor;
}

export function SnapSwitch({ props: { name, label, value, defaultChecked }, accent }: Props) {
    const { fields, setSwitch } = useSnapContext();
    const defaultValue = defaultChecked ?? value ?? false;
    const stored = fields.switches[name];
    const checked = stored !== undefined ? stored : defaultValue;
    const labelId = useId();

    useLayoutEffect(() => {
        if (stored !== undefined) return;
        setSwitch(name, defaultValue);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    return (
        <div className="flex w-full items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
            {label ? (
                <span id={labelId} className="text-main text-sm">
                    {label}
                </span>
            ) : null}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                // Without a label the snap's field name is the only name it has.
                aria-labelledby={label ? labelId : undefined}
                aria-label={label ? undefined : name}
                onClick={() => setSwitch(name, !checked)}
                className={cn(
                    'focus-visible:ring-highlight relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                    checked ? ACCENT_COLOR_MAP[accent] : 'bg-line',
                )}
            >
                <span
                    className={cn(
                        'pointer-events-none inline-block size-5 rounded-full bg-white shadow ring-0 transition',
                        checked ? 'translate-x-5' : 'translate-x-0',
                    )}
                />
            </button>
        </div>
    );
}
