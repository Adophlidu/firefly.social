'use client';

import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { memo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

export const FormTextareaDemo = memo(function FormTextareaDemo() {
    const methods = useForm({ defaultValues: { bio: '' } });
    return (
        <FormProvider {...methods}>
            <FormTextarea name="bio" placeholder="Bio" rows={3} className="w-64" />
        </FormProvider>
    );
});
