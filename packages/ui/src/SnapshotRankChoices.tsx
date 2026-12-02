'use client';

import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { EqualIcon } from '@dimensiondev/icons/EqualIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { Reorder } from 'framer-motion';
import { memo, type PointerEvent, useEffect, useRef } from 'react';

import { IconButton } from '#/IconButton.js';

const EMPTY_LIST: never[] = [];

// Framer starts a drag on pointerdown anywhere inside a Reorder.Item; the row buttons opt out.
const stopDrag = (event: PointerEvent) => event.stopPropagation();

export interface SnapshotRankChoicesProps {
    choices: string[];
    disabled?: boolean;
    value?: number[];
    onChange?: (value: number[]) => void;
}

export const SnapshotRankChoices = memo<SnapshotRankChoicesProps>(function SnapshotRankChoice({
    choices,
    disabled = false,
    onChange,
    value = EMPTY_LIST,
}) {
    const { t } = useLingui();
    const containerRef = useRef<HTMLDivElement>(null);
    // A removed row unmounts with the focused button; hand focus to the choice it returns to.
    const pendingFocusRef = useRef<number | null>(null);

    const selectedChoices = value.map((value) => {
        return choices[value - 1];
    });

    useEffect(() => {
        const index = pendingFocusRef.current;
        if (index === null) return;
        pendingFocusRef.current = null;
        containerRef.current?.querySelector<HTMLButtonElement>(`[data-choice-index="${index}"]`)?.focus();
    }, [value]);

    const commit = (next: string[]) => {
        onChange?.(next.map((x) => choices.indexOf(x) + 1));
    };

    const move = (from: number, to: number) => {
        if (disabled || to < 0 || to >= selectedChoices.length) return;
        const next = [...selectedChoices];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        commit(next);
    };

    const remove = (index: number) => {
        if (disabled) return;
        pendingFocusRef.current = choices.indexOf(selectedChoices[index]);
        commit(selectedChoices.filter((_, i) => i !== index));
    };

    return (
        <div ref={containerRef}>
            {selectedChoices.length ? (
                <Reorder.Group
                    axis="y"
                    className="mb-2 flex flex-col gap-2"
                    values={selectedChoices}
                    onReorder={commit}
                >
                    {selectedChoices.map((choice, index) => {
                        const isFirst = index === 0;
                        const isLast = index === selectedChoices.length - 1;
                        return (
                            <Reorder.Item key={choice} value={choice}>
                                <div
                                    className={cn(
                                        'border-highlight bg-highlight/10 text-highlight flex min-h-9 w-full items-center justify-between gap-1 rounded-lg border py-0.5 pl-3 pr-1',
                                        {
                                            'opacity-40': disabled,
                                        },
                                    )}
                                >
                                    <span className="flex-1 truncate pr-2 text-sm font-bold leading-[18px]">
                                        #{index + 1} {choice}
                                    </span>
                                    {/* aria-disabled, not disabled: a disabled button drops keyboard focus at the end of the list. */}
                                    <IconButton
                                        icon={ArrowUpIcon}
                                        size="sm"
                                        label={t`Move ${choice} up`}
                                        aria-disabled={disabled || isFirst || undefined}
                                        className={cn({ 'cursor-default opacity-40': disabled || isFirst })}
                                        onPointerDown={stopDrag}
                                        onClick={() => move(index, index - 1)}
                                    />
                                    <IconButton
                                        icon={ArrowDownIcon}
                                        size="sm"
                                        label={t`Move ${choice} down`}
                                        aria-disabled={disabled || isLast || undefined}
                                        className={cn({ 'cursor-default opacity-40': disabled || isLast })}
                                        onPointerDown={stopDrag}
                                        onClick={() => move(index, index + 1)}
                                    />
                                    <IconButton
                                        icon={CloseIcon}
                                        size="sm"
                                        label={t`Remove ${choice} from ranking`}
                                        aria-disabled={disabled || undefined}
                                        className={cn({ 'cursor-default': disabled })}
                                        onPointerDown={stopDrag}
                                        onClick={() => remove(index)}
                                    />
                                    <EqualIcon width={16} height={16} className="shrink-0" />
                                </div>
                            </Reorder.Item>
                        );
                    })}
                </Reorder.Group>
            ) : null}
            <div className="flex flex-col gap-2">
                {choices
                    .filter((x) => !selectedChoices.includes(x))
                    .map((choice) => (
                        <button
                            type="button"
                            key={choice}
                            data-choice-index={choices.indexOf(choice)}
                            disabled={disabled}
                            className={cn(
                                'text-main border-secondaryLine focus-visible:ring-highlight flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 disabled:cursor-default',
                                {
                                    'hover:border-highlight hover:text-highlight': !disabled,
                                    'opacity-40': disabled,
                                },
                            )}
                            onClick={() => {
                                onChange?.([...selectedChoices, choice].map((x) => choices.indexOf(x) + 1));
                            }}
                        >
                            <span className="flex-1 truncate text-sm font-bold leading-[18px]">{choice}</span>
                        </button>
                    ))}
            </div>
        </div>
    );
});
