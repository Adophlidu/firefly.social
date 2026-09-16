import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';
import { type FieldPath, type FieldValues, useFormContext, useWatch } from 'react-hook-form';

interface FormInputContainerProps<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends HTMLProps<HTMLDivElement> {
    isLoading?: boolean;
    maxLength?: number;
    name: TFieldName;
}

export function FormInputContainer<
    TFieldValues extends FieldValues = FieldValues,
    TFieldName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ className, children, isLoading, maxLength, name, ...props }: FormInputContainerProps<TFieldValues, TFieldName>) {
    const { control } = useFormContext<TFieldValues>();
    const value = useWatch({
        name,
        control,
    });
    return (
        <div className={classNames('relative', className)} {...props}>
            {children}
            {isLoading ? <LoadingIcon className="absolute bottom-2 right-2" /> : null}
            {maxLength && value && value.length > maxLength ? (
                <div className="text-medium text-fail absolute bottom-2 right-3 font-normal leading-6">
                    {value.length}/{maxLength}
                </div>
            ) : null}
        </div>
    );
}
