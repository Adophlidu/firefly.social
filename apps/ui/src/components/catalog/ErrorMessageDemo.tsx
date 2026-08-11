'use client';

import { ErrorMessage, ValidationErrorCode } from '@dimensiondev/ui/ErrorMessage';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

function renderValidationMessage(code: ValidationErrorCode, extra: string) {
    switch (code) {
        case ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR:
            return 'User Name is not available';
        case ValidationErrorCode.HANDLE_MIN_SIZE_ERROR:
            return `User Name should be at least ${extra} characters`;
        default:
            return null;
    }
}

export function ErrorMessageDemo() {
    const methods = useForm({ defaultValues: { handle: '' } });
    const { setError } = methods;

    useEffect(() => {
        setError('handle', { message: ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR });
    }, [setError]);

    return (
        <FormProvider {...methods}>
            <ErrorMessage name="handle" renderValidationMessage={renderValidationMessage} />
        </FormProvider>
    );
}
