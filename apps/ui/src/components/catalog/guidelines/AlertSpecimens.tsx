'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import {
    Alert,
    AlertAction,
    type AlertActionProps,
    AlertDescription,
    AlertDismiss,
    AlertTitle,
} from '@dimensiondev/ui/Alert';
import { IconButton } from '@dimensiondev/ui/IconButton';

interface DemoAlertProps {
    dismissInAction?: boolean;
    twoActions?: boolean;
    placement?: AlertActionProps['placement'];
}

export function DemoAlert({ dismissInAction, twoActions, placement }: DemoAlertProps) {
    if (twoActions) {
        return (
            <Alert className="w-[340px]">
                <MailIcon />
                <AlertTitle>Secure your account</AlertTitle>
                <AlertDescription>
                    Add an email address to secure your account and receive important notifications.
                </AlertDescription>
                <AlertAction placement={placement}>
                    <ActionButton size="sm">Add email</ActionButton>
                    <ActionButton size="sm" variant="secondary">
                        Skip
                    </ActionButton>
                </AlertAction>
            </Alert>
        );
    }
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
