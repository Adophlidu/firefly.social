'use client';

import { Source } from '@dimensiondev/enums';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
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

// Only the home feeds: elsewhere the banner gets in the way.
const HOME_FEED_ROUTES = ['/posts', '/following/posts'] as const;

interface AddEmailReminderBannerProps {
    className?: string;
}

/**
 * Reminds a signed-in account that has no email connection — one that left the
 * signup check on "Add Later" (#11616) — to add one, from the top of the content
 * column. Dismissed per account, in localStorage; binding any email (the CTA or
 * the settings page) hides it by the connections check. Shown on the home feeds only.
 */
export const AddEmailReminderBanner = memo(function AddEmailReminderBanner({ className }: AddEmailReminderBannerProps) {
    const pathname = stripLocalePathname(usePathname());
    const isHomeFeed = HOME_FEED_ROUTES.some((route) => isRoutePathname(pathname, route, true));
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
        isHomeFeed &&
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
        <Alert className={className}>
            <MailIcon />
            <AlertTitle>
                <Trans>Secure your account</Trans>
            </AlertTitle>
            <AlertDescription>
                <Trans>Add an email address to secure your account and receive important notifications.</Trans>
            </AlertDescription>
            <AlertAction>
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
                    className="-mr-1"
                    onClick={() => {
                        if (!accountId) return;
                        dismissEmailReminder(accountId);
                        setDismissedAccount(accountId);
                    }}
                />
            </AlertAction>
        </Alert>
    );
});
