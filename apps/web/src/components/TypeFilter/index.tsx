'use client';

import { TypeFilter as GenericTypeFilter, type TypeFilterOption } from '@dimensiondev/ui/TypeFilter';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { captureTypeFilterClickEvent } from '#/providers/telemetry/captureFilterTabEvent.js';

export type { TypeFilterOption };

interface BaseProps<T extends string> extends Omit<HTMLProps<HTMLDivElement>, 'title'> {
    multiple?: boolean;
    /** Section title above the list (defaults to “Type filter”). */
    title?: ReactNode;
    options?: Array<TypeFilterOption<T>>;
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
function TypeFilter<T extends string = string>({ title, ...rest }: SingleOptionProps<T> & MultipleOptionProps<T>) {
    return (
        <GenericTypeFilter
            {...rest}
            title={title ?? <Trans>Type filter</Trans>}
            signInLabel={<Trans>Sign in</Trans>}
            onTrackSelection={captureTypeFilterClickEvent}
        />
    );
}

const memoed: typeof TypeFilter = memo<SingleOptionProps & MultipleOptionProps>(TypeFilter);

export { memoed as TypeFilter };
