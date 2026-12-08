'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertAction, AlertDescription, AlertDismiss, AlertTitle } from '@dimensiondev/ui/Alert';
import { IconButton } from '@dimensiondev/ui/IconButton';

export function DemoAlert({ dismissInAction }: { dismissInAction?: boolean }) {
    return (
        <Alert className="w-[340px]">
            <MailIcon />
            <AlertTitle>Secure your account</AlertTitle>
            <AlertDescription>Add an email address to secure your account.</AlertDescription>
            <AlertAction>
                <ActionButton size="sm">Add email</ActionButton>
                {dismissInAction ? <IconButton icon={CloseIcon} label="Dismiss" size="sm" /> : null}
            </AlertAction>
            {dismissInAction ? null : <AlertDismiss label="Dismiss" />}
        </Alert>
    );
}
