'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

export interface QuestionOption {
    id: string;
    label: string;
    style?: string;
}

interface QuestionOptionListProps {
    requestId: string;
    options: readonly QuestionOption[];
    onSelect: (optionId: string) => void;
}

function wrapIndex(current: number, delta: number, length: number): number {
    return (current + delta + length) % length;
}

function isTextEntry(target: EventTarget | null): target is HTMLInputElement | HTMLTextAreaElement {
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

/**
 * Suggested answers for an Ask Question card. Arrow keys move the highlight
 * and Enter confirms — even while the composer textarea holds focus, as long
 * as that field is empty. A field with text keeps caret movement and submit
 * so a custom reply still types normally.
 */
export const QuestionOptionList = memo(function QuestionOptionList({
    requestId,
    options,
    onSelect,
}: QuestionOptionListProps) {
    const { t } = useLingui();
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const highlightedIndexRef = useRef(0);
    const onSelectRef = useRef(onSelect);
    const optionsRef = useRef(options);

    highlightedIndexRef.current = highlightedIndex;
    onSelectRef.current = onSelect;
    optionsRef.current = options;

    useEffect(() => {
        if (options.length === 0) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented) return;
            if (event.isComposing || event.key === 'Process') return;
            if (event.metaKey || event.ctrlKey || event.altKey) return;

            const target = event.target;
            // Slash-command menu in the composer owns arrow / enter keys.
            if (isTextEntry(target) && target.value.startsWith('/')) return;

            const fieldHasText = isTextEntry(target) && target.value.trim().length > 0;
            const count = optionsRef.current.length;

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                // A non-empty textarea is a draft — leave caret movement alone.
                if (fieldHasText && target instanceof HTMLTextAreaElement) return;
                event.preventDefault();
                event.stopPropagation();
                const delta = event.key === 'ArrowDown' ? 1 : -1;
                const next = wrapIndex(highlightedIndexRef.current, delta, count);
                highlightedIndexRef.current = next;
                setHighlightedIndex(next);
                return;
            }

            if (event.key !== 'Enter' || event.shiftKey) return;
            // Non-empty input/textarea keeps Enter (freeform send / composer send).
            if (fieldHasText) return;

            const option = optionsRef.current[highlightedIndexRef.current];
            if (!option) return;
            event.preventDefault();
            event.stopPropagation();
            onSelectRef.current(option.id);
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [options.length]);

    if (options.length === 0) return null;

    return (
        <div className="flex flex-col gap-1">
            <div
                role="listbox"
                aria-label={t`Suggested answers`}
                aria-activedescendant={
                    options[highlightedIndex] ? `${requestId}-${options[highlightedIndex].id}` : undefined
                }
            >
                {options.map((option, index) => {
                    const highlighted = index === highlightedIndex;
                    return (
                        <button
                            key={option.id}
                            id={`${requestId}-${option.id}`}
                            type="button"
                            role="option"
                            aria-selected={highlighted}
                            className={classNames(
                                'flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm',
                                { 'bg-lightBg': highlighted },
                            )}
                            onMouseEnter={() => setHighlightedIndex(index)}
                            onClick={() => onSelect(option.id)}
                        >
                            <span
                                className={classNames(
                                    'flex size-4 shrink-0 items-center justify-center rounded-full border',
                                    highlighted ? 'border-main' : 'border-second',
                                )}
                                aria-hidden
                            />
                            <span
                                className={classNames(
                                    'min-w-0 flex-1 whitespace-pre-wrap leading-5',
                                    highlighted
                                        ? option.style === 'danger'
                                            ? 'text-danger'
                                            : 'text-main'
                                        : 'text-second',
                                )}
                            >
                                {option.label}
                            </span>
                        </button>
                    );
                })}
            </div>
            <p className="text-second px-2 text-xs">
                <Trans>↑↓ to choose · Enter to confirm</Trans>
            </p>
        </div>
    );
});
