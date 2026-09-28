'use client';

import { PageRoute, SessionType } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { getSession, signIn } from 'next-auth/react';
import { type HTMLProps, useEffect, useState } from 'react';
import urlcat from 'urlcat';

interface Props extends HTMLProps<HTMLDivElement> {}

interface TwitterNextSession {
    type?: string;
    token?: { createdAt?: number };
}

// How long the page may stay visible after signIn() kicked off the redirect to X before
// we treat the round trip as dropped. Android Chrome does that when it cancels the
// return navigation behind its "open in the Firefly app" prompt; the page then keeps
// spinning with no way out.
const STALL_TIMEOUT = 10_000;
// A session minted within this window belongs to the attempt we just made.
const FRESH_SESSION_WINDOW = 5 * 60_000;

export function LoginTwitter(props: Props) {
    const pathname = usePathname();
    const [attempt, setAttempt] = useState(0);
    const [isStalled, setIsStalled] = useState(false);

    useEffect(() => {
        setIsStalled(false);
        signIn('twitter', {
            redirect: false,
            callbackUrl:
                pathname !== PageRoute.Profile && isRoutePathname(pathname, PageRoute.Profile)
                    ? urlcat(location.origin, '/profile?source=twitter')
                    : undefined,
        });

        const timer = setTimeout(async () => {
            if (document.visibilityState !== 'visible') return;
            const session = (await getSession()) as TwitterNextSession | null;
            const createdAt = (session?.token?.createdAt ?? 0) * 1000;
            if (session?.type === SessionType.Twitter && Date.now() - createdAt < FRESH_SESSION_WINDOW) {
                // the callback did run and set the cookie; a reload lets the profile store pick it up
                location.reload();
                return;
            }
            setIsStalled(true);
        }, STALL_TIMEOUT);
        const onPageHide = () => clearTimeout(timer);
        window.addEventListener('pagehide', onPageHide);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('pagehide', onPageHide);
        };
    }, [attempt]);

    return (
        <div
            {...props}
            className={classNames(
                'flex min-h-[200px] w-full flex-col items-center justify-center gap-4 md:w-[500px]',
                props.className,
            )}
        >
            {isStalled ? (
                <>
                    <div className="text-center text-sm leading-[16px] text-second">
                        <Trans>The sign-in with X did not complete.</Trans>
                    </div>
                    <ClickableButton
                        className="flex h-10 w-[200px] items-center justify-center rounded-lg bg-lightMain text-sm font-bold text-primaryBottom"
                        onClick={() => setAttempt((count) => count + 1)}
                    >
                        <Trans>Try again</Trans>
                    </ClickableButton>
                </>
            ) : (
                <>
                    <LoadingIcon />
                    <div className="mt-2 text-center text-sm leading-[16px] text-second">
                        <Trans>Please confirm the login with X.</Trans>
                    </div>
                </>
            )}
        </div>
    );
}
