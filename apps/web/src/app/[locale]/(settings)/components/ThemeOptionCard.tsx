'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

type ThemePreviewVariant = 'light' | 'dark' | 'system';

// Fixed palettes so each preview looks the same regardless of the active theme.
const PALETTES = {
    light: { bg: 'bg-[#f9f9f9]', panel: 'bg-white', line: 'bg-[#e7e7e7]', strong: 'bg-[#07101b]' },
    dark: { bg: 'bg-[#0d0d0d]', panel: 'bg-[#181818]', line: 'bg-[#2c2c2c]', strong: 'bg-[#f5f5f5]' },
};

function MiniWindow({ palette }: { palette: (typeof PALETTES)[keyof typeof PALETTES] }) {
    return (
        <div className={cn('absolute inset-0 flex gap-1.5 p-2', palette.bg)}>
            <div className="flex w-1/4 flex-col gap-1 pt-1">
                <div className="size-2.5 rounded-full bg-[#9250ff]" />
                <div className={cn('mt-1 h-1 w-full rounded-full', palette.line)} />
                <div className={cn('h-1 w-3/4 rounded-full', palette.line)} />
                <div className={cn('h-1 w-full rounded-full', palette.line)} />
            </div>
            <div className={cn('flex flex-1 flex-col gap-1.5 rounded-md p-1.5', palette.panel)}>
                <div className="flex items-center gap-1">
                    <div className={cn('size-2.5 shrink-0 rounded-full', palette.line)} />
                    <div className={cn('h-1 w-1/2 rounded-full', palette.strong)} />
                </div>
                <div className={cn('h-1 w-full rounded-full', palette.line)} />
                <div className={cn('h-1 w-5/6 rounded-full', palette.line)} />
                <div className={cn('mt-auto h-5 w-full rounded', palette.line)} />
            </div>
        </div>
    );
}

interface ThemeOptionCardProps {
    variant: ThemePreviewVariant;
    label: ReactNode;
    selected: boolean;
    onClick: () => void;
}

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
                    'relative aspect-[4/3] w-full overflow-hidden rounded-xl border transition-shadow',
                    selected
                        ? 'border-highlight ring-2 ring-highlight'
                        : 'border-line group-hover:ring-2 group-hover:ring-line',
                )}
            >
                {variant === 'system' ? (
                    <>
                        <MiniWindow palette={PALETTES.light} />
                        <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
                            <MiniWindow palette={PALETTES.dark} />
                        </div>
                    </>
                ) : (
                    <MiniWindow palette={PALETTES[variant]} />
                )}
            </div>
            <div className="flex items-center gap-1.5">
                <span
                    className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-full border',
                        selected ? 'border-highlight bg-highlight text-white' : 'border-third',
                    )}
                >
                    {selected ? <CheckIcon width={10} height={10} variant="filled" /> : null}
                </span>
                <span
                    className={cn(
                        'truncate text-medium leading-[18px] text-main',
                        selected ? 'font-bold' : 'font-normal',
                    )}
                >
                    {label}
                </span>
            </div>
        </ClickableButton>
    );
});
