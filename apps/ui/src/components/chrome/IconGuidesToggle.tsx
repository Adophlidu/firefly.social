'use client';

import { AlignMiddleIcon } from '@dimensiondev/icons/AlignMiddleIcon';
import { cn } from '@dimensiondev/utils/cn';
import { usePathname } from 'next/navigation.js';
import { memo, useEffect, useState } from 'react';

import { readIconGuides, setIconGuides } from '#/helpers/iconGuides.js';

export const IconGuidesToggle = memo(function IconGuidesToggle() {
    const pathname = usePathname();
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        setVisible(readIconGuides());
    }, []);

    if (pathname !== '/icons') return null;

    return (
        <button
            type="button"
            aria-pressed={visible}
            aria-label={visible ? 'Hide icon guides' : 'Show icon guides'}
            title={visible ? 'Hide icon guides' : 'Show icon guides'}
            className={cn(
                'rounded-lg border p-1.5 transition-colors hover:border-fireflyBrand hover:text-main',
                visible ? 'border-fireflyBrand text-fireflyBrand' : 'border-secondaryLine text-second',
            )}
            onClick={() => {
                const next = !visible;
                setIconGuides(next);
                setVisible(next);
            }}
        >
            <AlignMiddleIcon className="size-5" aria-hidden />
        </button>
    );
});
