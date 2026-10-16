'use client';

import { useInterval } from '@dimensiondev/hooks/useInterval';
import { HourglassIcon } from '@dimensiondev/icons/HourglassIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLProps, useState } from 'react';

import { getTimeLeft } from '#/helpers/formatTimestamp.js';

interface TimerProps extends HTMLProps<HTMLDivElement> {
    endTime: number;
    icon?: React.ReactNode;
}

export function Timer({ endTime, className, icon }: TimerProps) {
    const [now, setNow] = useState(Date.now());

    const timeLeft = getTimeLeft(endTime, now);
    const isExpired = dayjs(now).isAfter(endTime);

    useInterval(
        () => {
            setNow(Date.now());
        },
        !isExpired ? 1000 : null,
    );
    if (isExpired || !timeLeft) return null;
    return (
        <div
            className={classNames(
                'flex items-center justify-center gap-[6px] text-nowrap rounded-full bg-[#E8E8FF] px-[13px] py-[7px] opacity-75 backdrop-blur-[5px]',
                className,
            )}
        >
            {icon || <HourglassIcon width={12} height={12} />}
            <span className="flex-1 text-xs leading-4">
                <Trans>
                    {timeLeft.hours}h: {timeLeft.minutes}m: {timeLeft.seconds}s
                </Trans>
            </span>
        </div>
    );
}
