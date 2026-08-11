'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useState } from 'react';

interface Props {
    label: ReactNode;
    value: ReactNode;
    valueClassName?: string;
    valueTitle?: string;
    description?: ReactNode;
    helpLabel?: string;
}

export const PerpsMetric = memo(function PerpsMetric({
    label,
    value,
    valueClassName,
    valueTitle,
    description,
    helpLabel,
}: Props) {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div
            data-testid="perps-market-metric"
            className="relative flex shrink-0 flex-col items-start justify-center px-2 py-1"
        >
            {description ? (
                <button
                    type="button"
                    aria-label={helpLabel}
                    aria-expanded={isOpen}
                    className="text-third focus-visible:ring-highlight text-xs leading-[14px] whitespace-nowrap outline-none focus-visible:rounded focus-visible:ring-2"
                    onClick={() => setIsOpen((value) => !value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Escape') setIsOpen(false);
                    }}
                >
                    {label}
                </button>
            ) : (
                <span className="text-third text-xs leading-[14px] whitespace-nowrap">{label}</span>
            )}
            <span
                data-testid="perps-market-metric-value"
                title={valueTitle}
                className={classNames(
                    'block text-sm leading-5 font-semibold whitespace-nowrap tabular-nums',
                    valueClassName ?? 'text-main',
                )}
            >
                {value}
            </span>
            {isOpen ? (
                <span
                    role="tooltip"
                    className="bg-tooltipBg text-primaryBottom absolute top-12 left-2 z-40 w-64 rounded-lg p-3 text-xs leading-5 shadow-lg"
                >
                    {description}
                </span>
            ) : null}
        </div>
    );
});
