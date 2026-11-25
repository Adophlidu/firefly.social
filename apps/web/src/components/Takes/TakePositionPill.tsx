'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type CSSProperties, memo, type ReactNode } from 'react';

type TakePositionPillTone = 'success' | 'danger' | 'neutral';

export interface TakePositionPillProps {
    /** Preset colours; `style` overrides them for team colours. */
    tone?: TakePositionPillTone;
    style?: CSSProperties;
    /** Team logo before the text. */
    icon?: ReactNode;
    /** The ▾ of a multi-position badge. */
    trailing?: ReactNode;
    className?: string;
    children: ReactNode;
}

/**
 * The capsule the Take cell shows after the author's name (Figma `NFT Action
 * Label`): 24px high, 8px radius, 14px medium text. Not `@dimensiondev/ui/Badge`,
 * whose 20px / 4px-radius shape the design does not use here.
 */
export const TakePositionPill = memo(function TakePositionPill({
    tone = 'neutral',
    style,
    icon,
    trailing,
    className,
    children,
}: TakePositionPillProps) {
    return (
        <span
            className={cn(
                'inline-flex h-6 min-w-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm font-medium leading-5',
                {
                    'bg-success/10 text-success': tone === 'success',
                    'bg-fail/10 text-fail': tone === 'danger',
                    'bg-lightBg text-main': tone === 'neutral',
                },
                className,
            )}
            style={style}
        >
            {icon}
            <span className="truncate">{children}</span>
            {trailing}
        </span>
    );
});
