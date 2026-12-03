import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';
import { type FieldPath, type FieldValues, type RegisterOptions, useFormContext } from 'react-hook-form';

import { useFormControlA11y } from '#/formControlA11y.js';

function inputClassName({
    error,
    className,
}: {
    error?: boolean;
    className?: string;
} = {}) {
    return cn(
        'bg-bg text-main leading-12 border-fieldBorder h-12 w-full rounded-2xl border !outline-offset-0 ring-0 duration-100 focus:bg-transparent focus:outline-1',
        error ? 'border-danger focus:shadow-inputDanger focus:ring-fail/50' : 'focus:ring-highlight/50',
        className,
    );
}

interface InputProps<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends HTMLProps<HTMLInputElement> {
    name: TFieldName;
    options?: RegisterOptions<TFieldValues, TFieldName>;
}

export function FormInput<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, options, className, id, 'aria-describedby': describedBy, ...props }: InputProps<TFieldValues, TFieldName>) {
    const { register } = useFormContext<TFieldValues>();
    const { invalid, props: a11y } = useFormControlA11y<TFieldValues>(name, { id, 'aria-describedby': describedBy });
    return (
        <input
            className={inputClassName({ error: invalid, className })}
            autoComplete="off"
            spellCheck="false"
            {...a11y}
            {...props}
            {...register(name, options)}
        />
    );
}
