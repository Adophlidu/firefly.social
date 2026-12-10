'use client';

import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, useCallback, useRef } from 'react';

export interface SearchInputProps extends HTMLProps<HTMLInputElement> {
    onClear?: () => void;
    iconClassName?: string;
}

/**
 * A chrome-less search field: transparent, no border, no own focus ring.
 * Call sites wrap it in a rounded shell and show focus with `focus-within`
 * (e.g. `focus-within:border-highlight`). A ring on this input would ignore
 * the shell's radius and draw a square purple outline inside it.
 */
export const SearchInput = memo(function SearchInput({
    onClear,
    ref,
    placeholder,
    iconClassName,
    ...rest
}: SearchInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    // The caller's ref and the one the clear button uses both point at the input.
    const setInputRef = useCallback(
        (node: HTMLInputElement | null) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
        },
        [ref],
    );

    return (
        <label className="relative flex w-full flex-1 items-center">
            <input
                type="search"
                name="searchText"
                autoComplete="off"
                spellCheck="false"
                ref={setInputRef}
                {...rest}
                className={cn(
                    'placeholder:text-secondary dark:text-input w-full border-0 bg-transparent py-2 text-base md:text-sm md:leading-6',
                    'outline-none focus:border-0 focus:outline-0 focus:ring-0',
                    rest.className,
                )}
            />
            {!rest.value ? (
                // Held to the input's width: a long placeholder in a narrow field ellipsizes on one line
                // instead of wrapping out of the box. The clear button only shows once there is a value.
                <span className="text-secondary pointer-events-none absolute inset-x-0 truncate px-3 text-base md:text-sm md:leading-6">
                    {placeholder || <Trans>Search...</Trans>}
                </span>
            ) : null}
            {rest.value ? (
                <ClearButton
                    type="button"
                    IconProps={{ className: iconClassName ?? '!text-inherit' }}
                    size="sm"
                    onClick={() => {
                        onClear?.();
                        inputRef.current?.focus();
                    }}
                />
            ) : null}
        </label>
    );
});
