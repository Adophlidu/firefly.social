'use client';

import { FormField } from '@dimensiondev/ui/FormField';
import { FormInput } from '@dimensiondev/ui/FormInput';
import { FormTextarea } from '@dimensiondev/ui/FormTextarea';
import { memo, useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

/** Validates on mount so the error state is visible right away; type 3+ characters to clear it. */
export const FormFieldInputDemo = memo(function FormFieldInputDemo() {
    const methods = useForm({ mode: 'onChange', defaultValues: { username: 'a' } });
    const { trigger } = methods;
    useEffect(() => {
        void trigger();
    }, [trigger]);
    return (
        <FormProvider {...methods}>
            <FormField
                name="username"
                label="Username"
                description="Shown on your profile."
                className="w-full max-w-sm"
            >
                <FormInput
                    name="username"
                    options={{ minLength: { value: 3, message: 'Username must be at least 3 characters.' } }}
                />
            </FormField>
        </FormProvider>
    );
});

export const FormFieldTextareaDemo = memo(function FormFieldTextareaDemo() {
    const methods = useForm({ mode: 'onChange', defaultValues: { bio: '' } });
    return (
        <FormProvider {...methods}>
            <FormField name="bio" label="Bio" description="Up to 80 characters." className="w-full max-w-sm">
                <FormTextarea
                    name="bio"
                    rows={3}
                    className="px-3 py-2"
                    options={{ maxLength: { value: 80, message: 'Bio should not exceed 80 characters.' } }}
                />
            </FormField>
        </FormProvider>
    );
});
