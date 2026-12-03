'use client';

import type { ReactNode } from 'react';
import { type FieldPath, type FieldValues, get, useFormContext, useFormState } from 'react-hook-form';

import { Field, FieldDescription, FieldError, FieldLabel, type FieldProps } from '#/Field.js';

export interface FormFieldProps<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<FieldProps, 'invalid'> {
    /** Name of the react-hook-form field this Field reports on. */
    name: TFieldName;
    label?: ReactNode;
    /** Extra classes for the label, e.g. to match a screen's typography. */
    labelClassName?: string;
    description?: ReactNode;
    /**
     * Replaces the default error, which is the react-hook-form error message of `name`.
     * Rendered as given, so pass a `FieldError`, `FormErrorText` or `ErrorMessage` element.
     */
    error?: ReactNode;
}

/**
 * react-hook-form adapter for `Field`: derives `invalid` and the error text from the form state of `name`.
 * Put a `FormInput` / `FormTextarea` (or any control that calls `useField()`) inside as `children`.
 */
export function FormField<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, label, labelClassName, description, error, children, ...rest }: FormFieldProps<TFieldValues, TFieldName>) {
    const { control } = useFormContext<TFieldValues>();
    const { errors } = useFormState({ control });
    const fieldError = get(errors, name);
    const message = typeof fieldError?.message === 'string' ? fieldError.message : undefined;

    return (
        <Field {...rest} invalid={!!fieldError}>
            {label ? <FieldLabel className={labelClassName}>{label}</FieldLabel> : null}
            {children}
            {description ? <FieldDescription>{description}</FieldDescription> : null}
            {error ?? <FieldError>{message}</FieldError>}
        </Field>
    );
}
