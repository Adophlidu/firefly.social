'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

/** "+2.5" / "-2.5" / "0" — the sign is omitted for zero, shown for everything else unless suppressed. */
export function formatLine(line: number, showPositiveSign = true): string {
    if (line === 0) return '0';
    const sign = showPositiveSign && line > 0 ? '+' : '';
    return `${sign}${line}`;
}

interface SportLineSelectorProps {
    lines: number[];
    selectedLine: number;
    onSelect: (line: number) => void;
}

export const SportLineSelector = memo(function SportLineSelector({
    lines,
    selectedLine,
    onSelect,
}: SportLineSelectorProps) {
    if (lines.length <= 1) return null;

    return (
        <div className="flex flex-wrap gap-1.5">
            {lines.map((line) => (
                <button
                    key={line}
                    type="button"
                    className={classNames(
                        'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                        line === selectedLine
                            ? 'bg-lightMain text-primaryBottom'
                            : 'bg-bg text-second hover:bg-lightBg',
                    )}
                    onClick={() => onSelect(line)}
                >
                    {formatLine(line)}
                </button>
            ))}
        </div>
    );
});
