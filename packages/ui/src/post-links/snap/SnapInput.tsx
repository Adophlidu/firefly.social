'use client';

import type { SnapInputProps } from '@dimensiondev/workers-snap';
import { useId } from 'react';

import { useSnapContext } from '#/post-links/snap/SnapContext.js';

interface Props {
    props: SnapInputProps;
}

export function SnapInput({ props: { name, label, placeholder, type = 'text', maxLength, defaultValue = '' } }: Props) {
    const { fields, setInput } = useSnapContext();
    const value = fields.inputs[name] ?? defaultValue;
    const id = useId();

    return (
        <div className="w-full">
            {label ? (
                <label htmlFor={id} className="text-secondary mb-1 block text-xs font-medium">
                    {label}
                </label>
            ) : null}
            <input
                id={id}
                aria-label={label ? undefined : placeholder}
                type={type}
                className="border-line1 bg-bg text-main placeholder:text-secondary w-full rounded-lg border px-3 py-2 text-base outline-none focus:ring-1 focus:ring-current md:text-sm"
                placeholder={placeholder}
                value={value}
                maxLength={maxLength}
                onChange={(e) => setInput(name, e.target.value)}
                onClick={(e) => e.stopPropagation()}
            />
        </div>
    );
}
