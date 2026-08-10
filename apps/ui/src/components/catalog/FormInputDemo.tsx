'use client';

import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormInputContainer } from '@dimensiondev/ui/FormInputContainer';
import { memo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

export const FormInputDemo = memo(function FormInputDemo() {
    const methods = useForm({ defaultValues: { displayName: 'catalog demo' } });
    return (
        <FormProvider {...methods}>
            <FormInputContainer name="displayName" className="w-64" maxLength={20}>
                <FormInput name="displayName" options={{ maxLength: 20 }} />
            </FormInputContainer>
        </FormProvider>
    );
});
