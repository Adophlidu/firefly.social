'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export type ThemeOptionVariant = 'light' | 'dark' | 'system';

// Fixed palettes so each preview looks the same regardless of the active theme.
const PALETTES = {
    light: { bg: 'bg-[#f2f2f2]', panel: 'bg-white', line: 'bg-[#e2e2e2]' },
    dark: { bg: 'bg-[#0d0d0d]', panel: 'bg-[#1f1f1f]', line: 'bg-[#333333]' },
};

function MiniScreen({ palette, className }: { palette: (typeof PALETTES)['light']; className?: string }) {
    return (
        <div className={cn('flex items-end p-3 pb-0', palette.bg, className)}>
            <div className={cn('flex h-full w-full flex-col gap-1.5 rounded-t-md p-2', palette.panel)}>
                <div className="bg-highlight size-2.5 rounded-full" />
                <div className={cn('h-1 w-3/4 rounded-full', palette.line)} />
                <div className={cn('h-1 w-1/2 rounded-full', palette.line)} />
            </div>
        </div>
    );
}

interface ThemeOptionCardProps {
    variant: ThemeOptionVariant;
    label: ReactNode;
    selected: boolean;
    onClick: () => void;
}

/** Radio card for a theme choice; place inside a `role="radiogroup"` container. */
export const ThemeOptionCard = memo(function ThemeOptionCard({
    variant,
    label,
    selected,
    onClick,
}: ThemeOptionCardProps) {
    return (
        <ClickableButton
            role="radio"
            aria-checked={selected}
            className="group flex min-w-0 flex-col gap-2 text-left"
            onClick={onClick}
        >
            <div
                className={cn(
                    'flex aspect-[4/3] w-full overflow-hidden rounded-xl border transition-shadow',
                    selected
                        ? 'border-highlight ring-highlight ring-2'
                        : 'border-line group-hover:ring-line group-hover:ring-2',
                )}
            >
                {variant === 'system' ? (
                    <>
                        <MiniScreen palette={PALETTES.light} className="w-1/2 pr-0 [&>div]:rounded-tr-none" />
                        <MiniScreen palette={PALETTES.dark} className="w-1/2 pl-0 [&>div]:rounded-tl-none" />
                    </>
                ) : (
                    <MiniScreen palette={PALETTES[variant]} className="w-full" />
                )}
            </div>
            {/* The label wraps rather than truncating: three cards on a 320px phone leave about 60px
                each, too little for "Follow System" (#11829 L22). The dot lines up with the first line. */}
            <div className="flex items-start gap-1.5">
                <span
                    className={cn(
                        'mt-px flex size-4 shrink-0 items-center justify-center rounded-full border',
                        selected ? 'border-highlight bg-highlight text-white' : 'border-third',
                    )}
                >
                    {selected ? <CheckIcon width={10} height={10} variant="filled" /> : null}
                </span>
                <span
                    className={cn(
                        'text-medium text-main min-w-0 break-words text-left leading-[18px]',
                        selected ? 'font-bold' : 'font-normal',
                    )}
                >
                    {label}
                </span>
            </div>
        </ClickableButton>
    );
});
