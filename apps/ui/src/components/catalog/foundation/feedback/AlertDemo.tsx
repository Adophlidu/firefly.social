'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { memo } from 'react';

export const AlertDemo = memo(function AlertDemo() {
    return (
        <div className="flex w-full max-w-xl flex-col gap-3">
            <Alert>
                <InfoCircleIcon />
                <AlertTitle>Heads up</AlertTitle>
                <AlertDescription>You can add an email address later from Settings.</AlertDescription>
            </Alert>
            <Alert>
                <MailIcon />
                <AlertTitle>Secure your account</AlertTitle>
                <AlertDescription>
                    Add an email address to secure your account and receive important notifications.
                </AlertDescription>
                <AlertAction>
                    <ActionButton size="sm">Add email</ActionButton>
                    <IconButton icon={CloseIcon} label="Dismiss" size="sm" className="-mr-1" />
                </AlertAction>
            </Alert>
        </div>
    );
});
