'use client';

import { useCallbackRef } from '@dimensiondev/hooks/useCallbackRef';
import { useInterval } from '@dimensiondev/hooks/useInterval';
import { formatBuybackRemaining } from '@dimensiondev/renaiss/formatBuybackRemaining';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

interface BuybackCountdownProps {
    expiresAt: string | number | Date | null | undefined;
    /** Called once when the offer expires (immediately when it already has). */
    onExpire?: () => void;
    className?: string;
}

const TICK_MS = 30_000;

function toTimestamp(value: BuybackCountdownProps['expiresAt']): number | null {
    if (value === null || value === undefined || value === '') return null;
    const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
    return Number.isFinite(time) ? time : null;
}

/** `Expires in: 21h:30m`, refreshed every 30 s; renders nothing without a deadline or once expired. */
export const BuybackCountdown = memo(function BuybackCountdown({
    expiresAt,
    onExpire,
    className,
}: BuybackCountdownProps) {
    const deadline = toTimestamp(expiresAt);
    const [now, setNow] = useState(() => Date.now());
    const remaining = deadline === null ? null : deadline - now;
    const expired = remaining !== null && remaining <= 0;

    useInterval(() => setNow(Date.now()), deadline === null || expired ? null : TICK_MS);

    const onExpireRef = useCallbackRef(onExpire);
    useEffect(() => {
        if (expired) onExpireRef.current?.();
    }, [expired, onExpireRef]);

    if (remaining === null || expired) return null;

    const text = formatBuybackRemaining(remaining);
    return (
        <p className={cn('text-[10px] leading-3 text-second', className)}>
            <Trans>
                Expires in: <span className="text-main">{text}</span>
            </Trans>
        </p>
    );
});
