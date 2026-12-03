'use client';

import { Checkbox } from '@dimensiondev/ui/Checkbox';
import { Field, FieldDescription, FieldError, FieldLabel, useField } from '@dimensiondev/ui/Field';
import { Input, inputFieldClassName, type InputProps } from '@dimensiondev/ui/Input';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '@dimensiondev/ui/Select';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

/** Wires an Input to the surrounding Field: id, aria-describedby and aria-invalid. */
const FieldInput = memo(function FieldInput({ hasError, ...props }: InputProps & { hasError?: boolean }) {
    const { id, descriptionId, errorId, invalid } = useField();
    const describedBy = [descriptionId, hasError ? errorId : undefined].filter(Boolean).join(' ');
    return (
        <Input
            {...props}
            id={id}
            aria-describedby={describedBy || undefined}
            aria-invalid={invalid || undefined}
            className={cn(inputFieldClassName, { 'border-danger': invalid })}
        />
    );
});

export const FieldDefaultDemo = memo(function FieldDefaultDemo() {
    return (
        <Field className="w-full max-w-sm">
            <FieldLabel>Display name</FieldLabel>
            <FieldInput placeholder="guanbinrui" />
        </Field>
    );
});

export const FieldDescriptionDemo = memo(function FieldDescriptionDemo() {
    return (
        <Field className="w-full max-w-sm">
            <FieldLabel>Username</FieldLabel>
            <FieldInput placeholder="guanbinrui" />
            <FieldDescription>Shown on your profile. You can change it once a month.</FieldDescription>
        </Field>
    );
});

export const FieldErrorDemo = memo(function FieldErrorDemo() {
    const [value, setValue] = useState('a');
    const error = value.length < 3 ? 'Username must be at least 3 characters.' : undefined;
    return (
        <Field invalid={!!error} className="w-full max-w-sm">
            <FieldLabel>Username</FieldLabel>
            <FieldInput value={value} onChange={(event) => setValue(event.target.value)} hasError={!!error} />
            <FieldDescription>Shown on your profile.</FieldDescription>
            <FieldError>{error}</FieldError>
        </Field>
    );
});

const FieldSelect = memo(function FieldSelect() {
    const { id, descriptionId, errorId, invalid } = useField();
    return (
        <SelectRoot>
            <SelectTrigger
                id={id}
                aria-describedby={[descriptionId, errorId].join(' ')}
                aria-invalid={invalid || undefined}
                className={cn({ 'border-danger': invalid })}
            >
                <SelectValue placeholder="Select a language" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="zh">中文</SelectItem>
                <SelectItem value="ja">日本語</SelectItem>
            </SelectContent>
        </SelectRoot>
    );
});

export const FieldSelectDemo = memo(function FieldSelectDemo() {
    return (
        <Field invalid className="w-full max-w-sm">
            <FieldLabel>Language</FieldLabel>
            <FieldSelect />
            <FieldDescription>Used for the interface and notifications.</FieldDescription>
            <FieldError>Choose a language to continue.</FieldError>
        </Field>
    );
});

const FieldCheckbox = memo(function FieldCheckbox() {
    const { id, descriptionId, errorId, invalid } = useField();
    return (
        <Checkbox
            id={id}
            aria-describedby={[descriptionId, errorId].join(' ')}
            aria-invalid={invalid || undefined}
            className={cn({ 'border-danger': invalid })}
        />
    );
});

export const FieldCheckboxDemo = memo(function FieldCheckboxDemo() {
    return (
        <Field invalid className="w-full max-w-sm">
            <div className="flex items-center gap-2">
                <FieldCheckbox />
                <FieldLabel>Accept terms and conditions</FieldLabel>
            </div>
            <FieldDescription>You need to accept before creating an account.</FieldDescription>
            <FieldError>You must accept the terms.</FieldError>
        </Field>
    );
});
