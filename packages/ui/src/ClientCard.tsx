'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { ClickableButton } from '#/ClickableButton.js';

/** Block margin and padding of a client-tool card's `CardSurface`, inline in a reply. */
export const CLIENT_CARD_SHELL = 'my-4 p-3';

interface ClientCardHeaderProps {
    /** 40px media: logo, avatar or image. */
    media?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    /** Right-aligned slot: a badge, a platform icon or a figure. */
    trailing?: ReactNode;
    /** Lets a long title (an event question) wrap to two lines. */
    titleLines?: 1 | 2;
    subtitleLines?: 1 | 2;
    /** Monospace subtitle, for addresses. */
    monoSubtitle?: boolean;
    className?: string;
}

/** The header row shared by the client-tool cards: media, title over subtitle, trailing slot. */
export const ClientCardHeader = memo(function ClientCardHeader({
    media,
    title,
    subtitle,
    trailing,
    titleLines = 1,
    subtitleLines = 1,
    monoSubtitle = false,
    className,
}: ClientCardHeaderProps) {
    return (
        <div className={cn('flex items-center gap-2', className)}>
            {media}
            <div className="flex min-w-0 flex-1 flex-col">
                <span
                    className={cn(
                        'text-main break-words text-sm font-bold leading-5',
                        titleLines === 2 ? 'line-clamp-2' : 'truncate',
                    )}
                >
                    {title}
                </span>
                {subtitle ? (
                    <span
                        className={cn(
                            'text-second text-xs leading-4',
                            subtitleLines === 2 ? 'line-clamp-2' : 'truncate',
                            { 'font-mono': monoSubtitle },
                        )}
                    >
                        {subtitle}
                    </span>
                ) : null}
            </div>
            {trailing}
        </div>
    );
});

/** Small grey pill for the header's trailing slot (`#3`, `50x`). */
export function ClientCardBadge({ children }: { children: ReactNode }) {
    return <span className="text-second bg-bg shrink-0 rounded-md px-1.5 py-0.5 text-xs leading-4">{children}</span>;
}

interface ClientCardStatProps {
    label: ReactNode;
    value: ReactNode;
    /** Green / red value, for PnL, returns and funding. */
    tone?: 'up' | 'down';
}

/** Label over value, laid out in a `ClientCardStats` row. */
export function ClientCardStat({ label, value, tone }: ClientCardStatProps) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-second truncate text-xs leading-4">{label}</span>
            <span
                className={cn(
                    'truncate text-sm font-medium tabular-nums leading-5',
                    tone === 'up' ? 'text-success' : tone === 'down' ? 'text-fail' : 'text-main',
                )}
            >
                {value}
            </span>
        </div>
    );
}

export function ClientCardStats({ children }: { children: ReactNode }) {
    return <div className="mt-3 flex gap-6">{children}</div>;
}

/** The headline number: a price or a series' latest value. */
export function ClientCardFigure({ children, className }: { children: ReactNode; className?: string }) {
    return <span className={cn('text-main text-2xl font-bold tabular-nums leading-7', className)}>{children}</span>;
}

interface ClientCardErrorProps {
    message: ReactNode;
    /** Omit when there is nothing to refetch (the card was given its data). */
    onRetry?: () => void;
}

/** Body of a card whose fetch failed: the reason, and a retry when the card fetched itself. */
export function ClientCardError({ message, onRetry }: ClientCardErrorProps) {
    return (
        <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
            {message}
            {onRetry ? (
                <ClickableButton
                    className="text-main border-line rounded-lg border px-3 py-1 text-sm font-bold"
                    onClick={onRetry}
                >
                    <Trans>Retry</Trans>
                </ClickableButton>
            ) : null}
        </div>
    );
}

/** Pending placeholder for `ClientCardHeader`; `square` matches image media, the default an avatar. */
export function ClientCardHeaderSkeleton({ square = false }: { square?: boolean }) {
    return (
        <div className="flex items-center gap-2">
            <span className={cn('bg-bg size-10 shrink-0', square ? 'rounded-lg' : 'rounded-full')} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="bg-bg h-4 w-2/5 rounded" />
                <span className="bg-bg h-3 w-1/4 rounded" />
            </div>
        </div>
    );
}

export function ClientCardStatsSkeleton({ count }: { count: number }) {
    return (
        <div className="mt-3 flex gap-6">
            {Array.from({ length: count }, (_, index) => (
                <span key={index} className="bg-bg h-9 w-20 rounded" />
            ))}
        </div>
    );
}
