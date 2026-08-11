'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useEffect, useRef } from 'react';

import styles from '#/components/Perps/PerpsResponsive.module.css';

interface Props {
    value: string;
    numericValue?: number | string;
    className?: string;
}

interface PreviousValue {
    display: string;
    numeric?: number;
}

function toFiniteNumber(value: number | string | undefined) {
    if (value === undefined) return undefined;
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
}

export const PerpsRollingNumber = memo(function PerpsRollingNumber({ value, numericValue, className }: Props) {
    const numeric = toFiniteNumber(numericValue);
    const previousRef = useRef<PreviousValue>({ display: value, numeric });
    const previous = previousRef.current;
    const hasChanged = previous.display !== value;
    const direction =
        numeric !== undefined && previous.numeric !== undefined && numeric < previous.numeric ? 'down' : 'up';

    useEffect(() => {
        previousRef.current = { display: value, numeric };
    }, [numeric, value]);

    return (
        <span className={classNames(styles.rollingNumber, className)}>
            {hasChanged ? (
                <span
                    aria-hidden
                    className={direction === 'up' ? styles.rollingNumberOutUp : styles.rollingNumberOutDown}
                >
                    {previous.display}
                </span>
            ) : null}
            <span
                key={value}
                className={
                    hasChanged
                        ? direction === 'up'
                            ? styles.rollingNumberInUp
                            : styles.rollingNumberInDown
                        : undefined
                }
            >
                {value}
            </span>
        </span>
    );
});
