'use client';

import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, useRef } from 'react';

export interface SearchInputProps extends HTMLProps<HTMLInputElement> {
    onClear?: () => void;
    iconClassName?: string;
}

export const SearchInput = memo(function SearchInput({
    onClear,
    ref,
    placeholder,
    iconClassName,
    ...rest
}: SearchInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <label className="relative flex w-full flex-1 items-center">
            <input
                type="search"
                name="searchText"
                autoComplete="off"
                spellCheck="false"
                ref={inputRef}
                {...rest}
                className={cn(
                    'placeholder:text-secondary dark:text-input w-full border-0 bg-transparent py-2 text-base md:text-sm md:leading-6',
                    'focus-visible:ring-highlight outline-none focus-visible:ring-2',
                    rest.className,
                )}
            />
            {!rest.value ? (
                <span className="text-secondary pointer-events-none absolute left-0 pl-3 text-base md:text-sm md:leading-6">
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
