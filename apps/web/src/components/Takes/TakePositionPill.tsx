'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo, type ReactNode } from 'react';

import {
    formatTakeBadgeUsd,
    resolveTakeTokenBadge,
    type TakePerpsPosition,
    type TakeTokenHolding,
} from '#/helpers/takes/takeBadges.js';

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
                'inline-flex h-6 min-w-0 shrink items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-sm font-medium leading-5',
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

/** `{leverage}x Long|Short - $value`, the one perps pill for live and snapshot positions. */
export const TakePerpsPositionPill = memo(function TakePerpsPositionPill({
    position,
    className,
}: {
    position: TakePerpsPosition;
    className?: string;
}) {
    const { side, leverage, value } = position;
    const amount = formatTakeBadgeUsd(value);
    return (
        <TakePositionPill tone={side === 'long' ? 'success' : 'danger'} className={className}>
            {side === 'long' ? (
                <Trans>
                    {leverage}x Long - {amount}
                </Trans>
            ) : (
                <Trans>
                    {leverage}x Short - {amount}
                </Trans>
            )}
        </TakePositionPill>
    );
});

/** `$value` for a priced holding worth $1+, else `{amount} {SYMBOL}`; the one token pill for live and snapshot. */
export const TakeTokenPositionPill = memo(function TakeTokenPositionPill({
    holding,
    className,
}: {
    holding: TakeTokenHolding;
    className?: string;
}) {
    const badge = resolveTakeTokenBadge(holding);
    return (
        <TakePositionPill tone={badge.tone === 'positive' ? 'success' : 'neutral'} className={className}>
            {badge.text}
        </TakePositionPill>
    );
});
