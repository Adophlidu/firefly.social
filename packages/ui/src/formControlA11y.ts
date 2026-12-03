import { type FieldPath, type FieldValues, get, useFormContext, useFormState } from 'react-hook-form';

import { useField } from '#/Field.js';

interface FormControlA11yProps {
    id?: string;
    'aria-describedby'?: string;
}

/**
 * Accessibility wiring shared by FormInput and FormTextarea.
 *
 * Inside a `Field` the control picks up `id` (so `FieldLabel`'s `htmlFor` matches) and has the description and error
 * ids appended to `aria-describedby`. Outside a `Field` every field id is `undefined`, so the output only reflects the
 * react-hook-form error state and the props the caller passed.
 */
export function useFormControlA11y<TFieldValues extends FieldValues>(
    name: FieldPath<TFieldValues>,
    { id, 'aria-describedby': describedByProp }: FormControlA11yProps,
) {
    const { control } = useFormContext<TFieldValues>();
    const { errors } = useFormState({ control });
    const field = useField();
    const hasError = !!get(errors, name);
    const invalid = hasError || field.invalid;
    const describedBy = [describedByProp, field.descriptionId, invalid ? field.errorId : undefined]
        .filter(Boolean)
        .join(' ');
    return {
        hasError,
        invalid,
        props: {
            id: id ?? field.id,
            'aria-describedby': describedBy || undefined,
            'aria-invalid': invalid ? (true as const) : undefined,
        },
    };
}
