'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, type Ref } from 'react';

export interface ChatModelMenuOption {
    id: string;
    label: string;
    description: string;
    icon: ReactNode;
}

export interface ChatModelMenuProps {
    options: readonly ChatModelMenuOption[];
    selectedId: string;
    onSelect: (id: string) => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatModelMenu = memo(function ChatModelMenu({ options, selectedId, onSelect, ref }: ChatModelMenuProps) {
    const { t } = useLingui();
    const selectedIndex = Math.max(
        0,
        options.findIndex((option) => option.id === selectedId),
    );
    const selected = options[selectedIndex];
    const lastIndex = options.length - 1;
    const percentOf = (index: number) => (lastIndex > 0 ? (index / lastIndex) * 100 : 0);
    const pct = percentOf(selectedIndex);

    return (
        <div
            ref={ref}
            className="border-line bg-primaryBottom shadow-popover absolute bottom-full right-0 z-10 mb-2 w-64 overflow-hidden rounded-2xl border"
        >
            <div className="flex flex-col gap-3 p-3">
                {selected ? (
                    <div className="flex items-center gap-2">
                        <span className="px-1">{selected.icon}</span>
                        <span className="flex flex-col">
                            <span className="text-main text-sm">{selected.label}</span>
                            <span className="text-second text-xs">{selected.description}</span>
                        </span>
                    </div>
                ) : null}

                <div className="px-5 pb-5">
                    <div className="relative flex h-5 items-center">
                        <div className="bg-line relative h-1 w-full rounded-full">
                            <div
                                className="bg-main h-full rounded-full transition-[width]"
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                        {options.map((option, index) => (
                            <span
                                key={option.id}
                                className={classNames(
                                    'absolute size-1.5 -translate-x-1/2 rounded-full',
                                    index <= selectedIndex ? 'bg-primaryBottom' : 'bg-second',
                                )}
                                style={{ left: `${percentOf(index)}%` }}
                            />
                        ))}
                        <span
                            className="bg-main border-primaryBottom shadow-popover pointer-events-none absolute size-4 -translate-x-1/2 rounded-full border-2 transition-[left]"
                            style={{ left: `${pct}%` }}
                        />
                        <input
                            type="range"
                            aria-label={t`Select model`}
                            aria-valuetext={selected?.label}
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                            min={0}
                            max={lastIndex}
                            step={1}
                            value={selectedIndex}
                            onChange={(event) => {
                                const next = options[Number(event.target.value)];
                                if (next) onSelect(next.id);
                            }}
                        />
                    </div>

                    <div className="relative">
                        {options.map((option, index) => (
                            <button
                                key={option.id}
                                type="button"
                                className={classNames(
                                    'absolute top-1 -translate-x-1/2 whitespace-nowrap text-xs',
                                    index === selectedIndex ? 'text-main font-bold' : 'text-second hover:text-main',
                                )}
                                style={{ left: `${percentOf(index)}%` }}
                                onClick={() => onSelect(option.id)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
});
