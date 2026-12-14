import { useCallbackRef } from '@dimensiondev/hooks/useCallbackRef';
import { formatBuybackRemaining } from '@dimensiondev/renaiss/formatBuybackRemaining';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

/** The countdown refreshes at least this often (minutes are rounded up, so 30 s is precise enough). */
const TICK_MS = 30_000;

function toTimestamp(value: string | number | Date | null | undefined): number | null {
    if (value === null || value === undefined || value === '') return null;
    const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
    return Number.isFinite(time) ? time : null;
}

interface Props {
    expiresAt: string | number | Date | null | undefined;
    /** Called once when the offer expires (right away when it already has). */
    onExpire?: () => void;
    className?: string;
}

/**
 * `Expires in: 21h:30m` under the Accept button (Figma 1207:16331). It ticks every 30 s and once
 * more at the deadline itself, so the cell drops the offer on time; it renders nothing without a
 * deadline or once expired.
 */
export const CardsBuybackCountdown = memo(function CardsBuybackCountdown({ expiresAt, onExpire, className }: Props) {
    const deadline = toTimestamp(expiresAt);
    const [now, setNow] = useState(() => Date.now());
    const remaining = deadline === null ? null : deadline - now;
    const expired = remaining !== null && remaining <= 0;

    useEffect(() => {
        if (remaining === null || expired) return;
        const timer = setTimeout(() => setNow(Date.now()), Math.min(TICK_MS, remaining));
        return () => clearTimeout(timer);
    }, [remaining, expired]);

    const onExpireRef = useCallbackRef(onExpire);
    useEffect(() => {
        if (expired) onExpireRef.current?.();
    }, [expired, onExpireRef]);

    if (remaining === null || expired) return null;

    const text = formatBuybackRemaining(remaining);
    return (
        <p className={cn('text-[10px] leading-3 text-ui-v2-text-secondary', className)}>
            <Trans>
                Expires in: <span className="text-ui-v2-text-primary">{text}</span>
            </Trans>
        </p>
    );
});
