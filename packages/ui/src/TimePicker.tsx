'use client';

import { useMount } from '@dimensiondev/hooks/useMount';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useRef } from 'react';

export interface TimePickerProps {
    open: boolean;
    onToggle: (x: boolean) => void;
    value: Date;
    onChange: (time: Date) => void;
    disabled?: boolean;
    className?: string;
    placeholder?: string;
}

interface TimeColumnProps {
    value: number;
    onChange: (value: number) => void;
    min: number;
    max: number;
    className?: string;
}

const TimeColumn = memo(function TimeColumn({ value, onChange, min, max, className }: TimeColumnProps) {
    const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const containerRef = useRef<HTMLDivElement>(null);
    const selectedItemRef = useRef<HTMLButtonElement>(null);

    useMount(() => {
        if (containerRef.current && selectedItemRef.current) {
            const container = containerRef.current;
            const selectedItem = selectedItemRef.current;

            const containerHeight = container.clientHeight;
            const itemHeight = selectedItem.clientHeight;
            const selectedItemTop = selectedItem.offsetTop;
            const scrollTop = selectedItemTop - containerHeight / 2 + itemHeight / 2;

            container.scrollTo({
                top: scrollTop,
                behavior: 'smooth',
            });
        }
    });

    return (
        <div
            ref={containerRef}
            className={cn(
                'no-scrollbar flex h-32 touch-pan-y flex-col overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]',
                className,
            )}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
        >
            {numbers.map((num) => (
                <button
                    type="button"
                    key={num}
                    ref={num === value ? selectedItemRef : null}
                    aria-pressed={num === value}
                    className={cn(
                        'focus-visible:ring-highlight flex h-8 w-12 shrink-0 cursor-pointer items-center justify-center rounded text-sm outline-none transition-all duration-200 focus-visible:ring-2',
                        {
                            'bg-lightHighlight rounded text-white': num === value,
                            'text-second': num !== value,
                        },
                    )}
                    onClick={() => onChange(num)}
                >
                    {num.toString().padStart(2, '0')}
                </button>
            ))}
        </div>
    );
});

export const TimePicker = memo(function TimePicker({ value, onChange, open, onToggle }: TimePickerProps) {
    const handleTimeChange = (date: Date) => {
        onChange(date);
        onToggle(false);
    };

    if (!open) return null;
    return (
        <div className="border-line bg-bgModal absolute right-[15px] top-12 z-50 flex flex-col gap-[6px] rounded-2xl border px-1 pt-2">
            <div className="flex items-center justify-center gap-4 p-1">
                <TimeColumn
                    value={value.getHours()}
                    onChange={(hours: number) => {
                        const result = new Date(value);
                        result.setHours(hours);
                        handleTimeChange(result);
                    }}
                    min={0}
                    max={23}
                />
                <div className="bg-line h-32 w-px" />
                <TimeColumn
                    value={value.getMinutes()}
                    onChange={(minutes: number) => {
                        const result = new Date(value);
                        result.setMinutes(minutes);
                        handleTimeChange(result);
                    }}
                    min={0}
                    max={59}
                />
            </div>
        </div>
    );
});
