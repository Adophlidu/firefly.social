import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';
import { type FieldPath, type FieldValues, type RegisterOptions, useFormContext } from 'react-hook-form';

import { useFormControlA11y } from '#/formControlA11y.js';

/**
 * The standard text-field skin: `bg-bg` fill, no resting border, `h-12 px-4 text-base`.
 * Used as-is on a `bg-bgModal` panel (white in light mode). Invalid fields take a danger
 * border; focus is a highlight ring. Export the class so a custom control (a prefixed
 * handle, a search field) can match without copying utilities.
 */
export function formInputClassName({
    error,
    className,
}: {
    error?: boolean;
    className?: string;
} = {}) {
    return cn(
        'bg-bg text-main placeholder:text-secondary leading-12 focus-visible:ring-highlight h-12 w-full rounded-2xl border border-transparent px-4 text-base !outline-offset-0 ring-0 duration-100 focus:bg-transparent focus:outline-1 focus-visible:ring-2',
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
            className={formInputClassName({ error: invalid, className })}
            autoComplete="off"
            spellCheck="false"
            {...a11y}
            {...props}
            {...register(name, options)}
        />
    );
}
