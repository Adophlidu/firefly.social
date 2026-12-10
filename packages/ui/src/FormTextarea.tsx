import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps, ReactNode } from 'react';
import { type FieldPath, type FieldValues, type RegisterOptions, useFormContext, useWatch } from 'react-hook-form';

import { useFormControlA11y } from '#/formControlA11y.js';

/**
 * The multi-line twin of `formInputClassName`: same fill, radius, focus ring and error border,
 * with `py-3` instead of a fixed height. Export the class so a plain `<textarea>` outside
 * react-hook-form can match without copying utilities.
 */
export function formTextareaClassName({
    error,
    className,
}: {
    error?: boolean;
    className?: string;
} = {}) {
    return cn(
        'bg-bg text-main placeholder:text-secondary focus-visible:ring-highlight w-full rounded-2xl border border-transparent px-4 py-3 text-base outline-none ring-0 duration-100 focus:bg-transparent focus-visible:ring-2',
        error ? 'border-danger focus:shadow-inputDanger focus:ring-fail/50' : 'focus:ring-highlight/50',
        className,
    );
}

interface TextareaProps<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<HTMLProps<HTMLTextAreaElement>, 'placeholder'> {
    name: TFieldName;
    placeholder?: ReactNode;
    options?: RegisterOptions<TFieldValues, TFieldName>;
}

export function FormTextarea<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
    name,
    options,
    className,
    placeholder,
    id,
    'aria-describedby': describedBy,
    ...props
}: TextareaProps<TFieldValues, TFieldName>) {
    const { register, control } = useFormContext<TFieldValues>();
    const value = useWatch<TFieldValues>({ control, name });
    const { invalid, props: a11y } = useFormControlA11y<TFieldValues>(name, { id, 'aria-describedby': describedBy });
    return (
        <div className="relative w-full">
            <textarea
                className={formTextareaClassName({ error: invalid, className })}
                autoComplete="off"
                spellCheck="false"
                {...a11y}
                {...props}
                {...register(name, options)}
            />
            {placeholder && !value ? (
                <span className="text-secondary pointer-events-none absolute left-0 px-4 pt-3 text-base">
                    {placeholder}
                </span>
            ) : null}
        </div>
    );
}
