'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import type { ButtonHTMLAttributes } from 'react';

/** The "Edit" pill on attachment thumbnails, the counterpart of RemoveButton. */
export function EditMediaButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            {...props}
            className={cn(
                'text-medium inline-flex h-7 items-center rounded-full bg-gray-500 px-3 font-bold text-white hover:bg-gray-600 active:bg-gray-600',
                className,
            )}
        >
            <Trans>Edit</Trans>
        </button>
    );
}
