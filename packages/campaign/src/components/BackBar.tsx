'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { cn } from '@dimensiondev/utils/cn';

import { goBack } from '#/bridge/goBack.js';

// Plain CSS instead of Tailwind classes (see Toaster). In Tailwind's `components` layer, so a
// campaign's utility classes win. 619px is `md` in apps/web, where the modal's close button appears.
const BACK_BAR_CSS = `
@layer components {
    .campaign-back-bar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; height: 56px; padding: 0 8px; }
    .campaign-back-bar button { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; cursor: pointer; }
    @media (min-width: 619px) { .campaign-back-bar { display: none; } }
}
`;

interface BackBarProps {
    /** Translated accessible name of the button. */
    label: string;
    className?: string;
    buttonClassName?: string;
}

/** Sticky back button for the widths where the firefly.social modal hides its own close button. */
export function BackBar({ label, className, buttonClassName }: BackBarProps) {
    return (
        <>
            <style>{BACK_BAR_CSS}</style>
            <div className={cn('campaign-back-bar', className)}>
                <button type="button" aria-label={label} onClick={goBack} className={buttonClassName}>
                    <ChevronLeftIcon aria-hidden width={24} height={24} />
                </button>
            </div>
        </>
    );
}
