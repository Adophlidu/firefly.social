'use client';

import {
    ErrorMessage as GenericErrorMessage,
    type ErrorMessageProps,
    ValidationErrorCode,
} from '@dimensiondev/ui/ErrorMessage';
import { safeUnreachable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';

export { ValidationErrorCode };

function renderValidationMessage(code: ValidationErrorCode, extra: string) {
    switch (code) {
        case ValidationErrorCode.LENS_HANDLE_ERROR:
            return <Trans>User Name must start with a letter/number, only _ allowed in between</Trans>;
        case ValidationErrorCode.FAR_HANDLE_ERROR:
            return (
                <Trans>User Name can only contain lowercase letters, numbers, and -, and should not start with -</Trans>
            );
        case ValidationErrorCode.HANDLE_MIN_SIZE_ERROR:
            return <Trans>User Name should be at least {extra} characters</Trans>;
        case ValidationErrorCode.HANDLE_MAX_SIZE_ERROR:
            return <Trans>User Name should not exceed {extra} characters</Trans>;
        case ValidationErrorCode.HANDLE_EMPTY_ERROR:
            return <Trans>User Name should not be blank</Trans>;
        case ValidationErrorCode.HANDLE_NOT_AVAILABLE_ERROR:
            return <Trans>User Name is not available</Trans>;
        case ValidationErrorCode.NAME_EMPTY_ERROR:
            return <Trans>Display Name should not be blank</Trans>;
        case ValidationErrorCode.NAME_MAX_SIZE_ERROR:
            return <Trans>Display Name should not exceed {extra} characters</Trans>;
        case ValidationErrorCode.BIO_MIN_SIZE_ERROR:
            return <Trans>Bio should be at least {extra} characters</Trans>;
        case ValidationErrorCode.BIO_MAX_SIZE_ERROR:
            return <Trans>Bio should not exceed {extra} characters</Trans>;
        default:
            safeUnreachable(code);
            return extra ? `${code}:${extra}` : code;
    }
}

export function ErrorMessage(props: Omit<ErrorMessageProps, 'renderValidationMessage'>) {
    return <GenericErrorMessage {...props} renderValidationMessage={renderValidationMessage} />;
}
