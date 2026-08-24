'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

export interface FollowupSuggestionsProps {
    /** Up to three things the user could say next. Nothing renders when this is empty. */
    suggestions: readonly string[];
    onSelect: (suggestion: string) => void;
    disabled?: boolean;
    className?: string;
}

/** Chips offering what the user could say next, rendered under a settled chat reply. */
export const FollowupSuggestions = memo(function FollowupSuggestions({
    suggestions,
    onSelect,
    disabled = false,
    className,
}: FollowupSuggestionsProps) {
    if (suggestions.length === 0) return null;

    return (
        <div className={classNames('flex flex-wrap gap-2', className)} role="group">
            {suggestions.map((suggestion) => (
                <button
                    key={suggestion}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelect(suggestion)}
                    className="border-secondaryLine bg-lightBg text-second hover:bg-line hover:text-main rounded-full border px-3 py-1.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {suggestion}
                </button>
            ))}
        </div>
    );
});
