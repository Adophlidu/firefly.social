'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { CircleCheckboxIcon } from '#/CircleCheckboxIcon.js';

const EMPTY_OPTIONS: never[] = [];

export interface TypeFilterOption<T extends string> {
    value: T;
    label: string | ReactNode;
    icon?: ReactNode;
    /** When true, show a Sign in label instead of the checkbox; clicking the row calls onSignIn instead of toggling. */
    signInAction?: boolean;
    onSignIn?: (event: React.MouseEvent) => void;
}

interface BaseProps<T extends string> extends Omit<HTMLProps<HTMLDivElement>, 'title'> {
    multiple?: boolean;
    /** Section title above the list. Defaults to "Type filter". */
    title?: ReactNode;
    options?: Array<TypeFilterOption<T>>;
    /** Called with the newly-selected value, or 'all' when a multi-select clears back to none. */
    onTrackSelection?: (value: T | 'all') => void;
}

interface SingleOptionProps<T extends string = string> extends BaseProps<T> {
    selectedOption?: T | null;
    onOptionChange?: (option: T) => void;
}

interface MultipleOptionProps<T extends string = string> extends BaseProps<T> {
    selectedOptions?: T[];
    onOptionsChange?: (options: T[], newValue: T) => void;
}

function TypeFilter<T extends string = string>(props: SingleOptionProps<T>): ReactNode;
function TypeFilter<T extends string = string>(props: MultipleOptionProps<T>): ReactNode;
function TypeFilter<T extends string = string>({
    multiple,
    title,
    selectedOption,
    onOptionChange,
    selectedOptions = EMPTY_OPTIONS as T[],
    onOptionsChange,
    options = EMPTY_OPTIONS as Array<TypeFilterOption<T>>,
    onTrackSelection,
    className,
    ...props
}: SingleOptionProps<T> & MultipleOptionProps<T>) {
    const showIconColumn = options.some((o) => o.icon);

    return (
        <div className={cn('flex flex-col gap-2', className)} {...props}>
            <div className="text-second text-sm font-normal">{title ?? <Trans>Type filter</Trans>}</div>
            {/* Rows bleed 8px into the container's padding so the hover surface wraps the
                content while the icon, label and indicator stay aligned with the title. */}
            <div role={multiple ? 'group' : 'radiogroup'} className="-mx-2 flex flex-col">
                {options.map((option) => {
                    const selected = multiple
                        ? selectedOptions.includes(option.value)
                        : selectedOption === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            role={option.signInAction ? undefined : multiple ? 'checkbox' : 'radio'}
                            aria-checked={option.signInAction ? undefined : selected}
                            className={cn(
                                'flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm outline-none transition-colors',
                                'hover:bg-bg active:bg-line focus-visible:ring-highlight/40 focus-visible:ring-2',
                            )}
                            onClick={(event) => {
                                if (option.signInAction) {
                                    option.onSignIn?.(event);
                                    return;
                                }
                                let newOptions: T[] = [];
                                if (multiple) {
                                    newOptions = selected
                                        ? selectedOptions.filter((x) => x !== option.value)
                                        : [...selectedOptions, option.value];
                                    onOptionsChange?.(newOptions, option.value);
                                } else {
                                    onOptionChange?.(option.value);
                                }
                                if (!selected) {
                                    onTrackSelection?.(option.value);
                                } else if (multiple && !newOptions.length) {
                                    onTrackSelection?.('all');
                                }
                            }}
                        >
                            {showIconColumn ? (
                                <span
                                    className={cn(
                                        'flex size-5 shrink-0 items-center justify-center [&_svg]:size-5',
                                        option.signInAction ? 'text-third' : 'text-main',
                                    )}
                                    aria-hidden
                                >
                                    {option.icon}
                                </span>
                            ) : null}
                            <span
                                className={cn(
                                    'min-w-0 flex-1 truncate',
                                    option.signInAction ? 'text-second' : 'text-main',
                                    selected ? 'font-semibold' : 'font-normal',
                                )}
                            >
                                {option.label}
                            </span>
                            {option.signInAction ? (
                                <span className="text-highlight shrink-0 font-medium">
                                    <Trans>Sign in</Trans>
                                </span>
                            ) : (
                                <CircleCheckboxIcon size={20} checked={selected} className="shrink-0" aria-hidden />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

const memoed: typeof TypeFilter = memo<SingleOptionProps & MultipleOptionProps>(TypeFilter);

export { memoed as TypeFilter };
