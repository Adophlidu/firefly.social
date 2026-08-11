'use client';

import { FormErrorText, type FormErrorTextProps } from '@dimensiondev/ui/FormErrorText';
import type { ReactNode } from 'react';
import { type Control, useFormState } from 'react-hook-form';

export enum ValidationErrorCode {
    LENS_HANDLE_ERROR = 'LENS_HANDLE_ERROR',
    FAR_HANDLE_ERROR = 'FAR_HANDLE_ERROR',
    HANDLE_MIN_SIZE_ERROR = 'HANDLE_MIN_SIZE_ERROR',
    HANDLE_MAX_SIZE_ERROR = 'HANDLE_MAX_SIZE_ERROR',
    HANDLE_EMPTY_ERROR = 'HANDLE_EMPTY_ERROR',
    HANDLE_NOT_AVAILABLE_ERROR = 'HANDLE_NOT_AVAILABLE_ERROR',
    NAME_EMPTY_ERROR = 'NAME_EMPTY_ERROR',
    NAME_MAX_SIZE_ERROR = 'NAME_MAX_SIZE_ERROR',
    BIO_MIN_SIZE_ERROR = 'BIO_MIN_SIZE_ERROR',
    BIO_MAX_SIZE_ERROR = 'BIO_MAX_SIZE_ERROR',
}

export interface ErrorMessageProps extends FormErrorTextProps {
    name: string;
    control?: Control;
    /** errorCode is `code` or `code:extra` (extra used by the min/max-size codes); renders the localized message. */
    renderValidationMessage: (code: ValidationErrorCode, extra: string) => ReactNode;
}

export function ErrorMessage({ name, control, renderValidationMessage, className, ...rest }: ErrorMessageProps) {
    const { errors } = useFormState({ control });
    const message = errors[name]?.message;
    if (!message || typeof message !== 'string') return null;

    const [code, extra] = message.split(':') as [ValidationErrorCode, string];

    return (
        <FormErrorText className={className} {...rest}>
            {renderValidationMessage(code, extra)}
        </FormErrorText>
    );
}
