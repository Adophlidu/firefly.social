'use client';

import { Source } from '@dimensiondev/enums';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { openLoginModal } from '#/controllers/openLoginModal.js';
import { dismissEmailReminder, isEmailReminderDismissed } from '#/helpers/emailReminderDismissed.js';
import { hasEmailConnection } from '#/helpers/resolveNextSignupStep.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import {
    captureEmailReminderClickEvent,
    captureEmailReminderExposeEvent,
} from '#/providers/telemetry/captureEmailReminderEvent.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface AddEmailReminderBannerProps {
    className?: string;
}

/**
 * Reminds a signed-in account that has no email connection — one that left the
 * signup check on "Add Later" (#11616) — to add one, from the top of the content
 * column. Dismissed per account, in localStorage; binding any email (the CTA or
 * the settings page) hides it by the connections check.
 */
export const AddEmailReminderBanner = memo(function AddEmailReminderBanner({ className }: AddEmailReminderBannerProps) {
    const isLoginFirefly = useIsLoginFirefly();
    const { data: connections } = useAllConnections();
    // profileId is a string for Firefly sessions and a number for social ones; normalize it for storage
    const profileId = useFireflyProfileStore.use.currentProfileSession()?.profileId ?? null;
    const accountId = profileId === null ? null : String(profileId);
    // localStorage is not reactive: remember the dismissal of this visit so the banner hides at once.
    const [dismissedAccount, setDismissedAccount] = useState<string | null>(null);
    const exposedRef = useRef(false);

    const needsEmail = !!connections && !hasEmailConnection(connections.__origin__);
    const visible =
        isLoginFirefly &&
        needsEmail &&
        !!accountId &&
        dismissedAccount !== accountId &&
        !isEmailReminderDismissed(accountId);

    // Count one impression per mount, the first time the banner is actually shown.
    useEffect(() => {
        if (!visible || exposedRef.current) return;
        exposedRef.current = true;
        captureEmailReminderExposeEvent();
    }, [visible]);

    if (!visible) return null;

    return (
        <div
            className={cn(
                'flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-warn p-4 text-sm font-bold text-white',
                className,
            )}
        >
            <MailIcon className="size-5 shrink-0 text-white" />
            <span className="min-w-0 flex-1">
                <Trans>Add an email address to secure your account and receive important notifications.</Trans>
            </span>
            <ActionButton
                size="sm"
                onClick={() => {
                    captureEmailReminderClickEvent();
                    openLoginModal({ source: Source.Email });
                }}
            >
                <Trans>Add email</Trans>
            </ActionButton>
            <IconButton
                icon={CloseIcon}
                label={t`Dismiss`}
                size="sm"
                className="-m-1 text-white"
                iconProps={{ className: 'text-white' }}
                onClick={() => {
                    if (!accountId) return;
                    dismissEmailReminder(accountId);
                    setDismissedAccount(accountId);
                }}
            />
        </div>
    );
});
