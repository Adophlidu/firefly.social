'use client';

import { CornerDownRightIcon } from '@dimensiondev/icons/CornerDownRightIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

export interface FollowupSuggestionsProps {
    /** Up to three things the user could say next. Nothing renders when this is empty. */
    suggestions: readonly string[];
    onSelect: (suggestion: string) => void;
    disabled?: boolean;
    className?: string;
}

/** Suggested follow-ups the user could say next, rendered under a settled chat reply. */
export const FollowupSuggestions = memo(function FollowupSuggestions({
    suggestions,
    onSelect,
    disabled = false,
    className,
}: FollowupSuggestionsProps) {
    if (suggestions.length === 0) return null;

    return (
        <ul className={classNames('flex flex-col gap-1', className)}>
            {suggestions.map((suggestion) => (
                <li key={suggestion}>
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelect(suggestion)}
                        className="text-second hover:text-main flex w-full items-start gap-2 py-1 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <CornerDownRightIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <span className="min-w-0 flex-1 leading-5">{suggestion}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
});
