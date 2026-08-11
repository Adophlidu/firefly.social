'use client';

import { ErrorMessage, ValidationErrorCode } from '@dimensiondev/ui/ErrorMessage';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

export function ErrorMessageDemo() {
    const methods = useForm({ defaultValues: { handle: '' } });
    const { setError } = methods;

    useEffect(() => {
        setError('handle', { message: ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR });
    }, [setError]);

    return (
        <FormProvider {...methods}>
            <ErrorMessage name="handle" />
        </FormProvider>
    );
}
