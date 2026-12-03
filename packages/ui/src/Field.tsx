'use client';

import { cn } from '@dimensiondev/utils/cn';
import { createContext, type HTMLAttributes, type LabelHTMLAttributes, memo, useContext, useId, useMemo } from 'react';

export interface FieldContextValue {
    /** Put on the control (`id`) so FieldLabel's `htmlFor` points at it. */
    id: string | undefined;
    /** Id of FieldDescription; add it to the control's `aria-describedby`. */
    descriptionId: string | undefined;
    /** Id of FieldError; add it to the control's `aria-describedby` while an error is shown. */
    errorId: string | undefined;
    /** Put on the control as `aria-invalid`. */
    invalid: boolean;
}

const EMPTY_FIELD: FieldContextValue = {
    id: undefined,
    descriptionId: undefined,
    errorId: undefined,
    invalid: false,
};

const FieldContext = createContext<FieldContextValue>(EMPTY_FIELD);

/**
 * Ids and invalid state of the surrounding Field, for wiring a control up to its label, description and error.
 * Outside a Field every id is `undefined` and `invalid` is `false`, so a control can call it unconditionally.
 */
export function useField(): FieldContextValue {
    return useContext(FieldContext);
}

export interface FieldProps extends HTMLAttributes<HTMLDivElement> {
    /** Marks the control invalid; exposed to the control through `useField().invalid`. */
    invalid?: boolean;
    /** Base id for the control; generated with `useId` when omitted. */
    id?: string;
}

/** Groups a label, a control, a description and an error, and shares their ids through context. */
export const Field = memo<FieldProps>(function Field({ invalid = false, id: idProp, className, children, ...rest }) {
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const value = useMemo<FieldContextValue>(
        () => ({ id, descriptionId: `${id}-description`, errorId: `${id}-error`, invalid }),
        [id, invalid],
    );

    return (
        <FieldContext.Provider value={value}>
            <div {...rest} data-invalid={invalid ? '' : undefined} className={cn('grid gap-2', className)}>
                {children}
            </div>
        </FieldContext.Provider>
    );
});

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {}

export const FieldLabel = memo<FieldLabelProps>(function FieldLabel({ className, htmlFor, ...rest }) {
    const { id } = useField();
    return <label {...rest} htmlFor={htmlFor ?? id} className={cn('text-main text-sm font-medium', className)} />;
});

export interface FieldDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {}

export const FieldDescription = memo<FieldDescriptionProps>(function FieldDescription({ className, ...rest }) {
    const { descriptionId } = useField();
    return <p id={descriptionId} {...rest} className={cn('text-second text-sm', className)} />;
});

export interface FieldErrorProps extends HTMLAttributes<HTMLParagraphElement> {}

/** Renders nothing without children, so `<FieldError>{error}</FieldError>` can stay mounted. */
export const FieldError = memo<FieldErrorProps>(function FieldError({ className, children, ...rest }) {
    const { errorId } = useField();
    if (children === undefined || children === null || children === false || children === '') return null;
    return (
        <p id={errorId} role="alert" {...rest} className={cn('text-danger text-sm', className)}>
            {children}
        </p>
    );
});
