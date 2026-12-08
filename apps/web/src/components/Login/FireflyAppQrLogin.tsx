'use client';

import { useRouter } from '@bprogress/next';
import FireflyLogo from '@dimensiondev/assets/firefly-small.svg';
import type { SignupStep } from '@dimensiondev/enums';
import { useMount } from '@dimensiondev/hooks/useMount';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memo, useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import urlcat from 'urlcat';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { openAppSchemes } from '#/helpers/openAppSchemes.js';
import { resolveScanCallbackURL } from '#/helpers/resolveScanCallbackURL.js';
import { rememberScanLoginIntent } from '#/helpers/scanLoginIntent.js';
import { usePollingAppScanLogin } from '#/hooks/usePollingAppScanLogin.js';
import { getDesktopLinkInfo } from '#/providers/firefly/endpoint/getDesktopLinkInfo.js';
import { rememberSignupReturnStep } from '#/services/resolveSignupReturnPath.js';
import { DeviceType } from '#/types/device.js';

const OTP_QUERY_KEY = ['sign-in-with-firefly-app-otp'];
const LINK_INFO_QUERY_KEY = ['desktop-link-info-session'];

function generateOTP() {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const number = array[0] % 1000000;
    return number.toString().padStart(6, '0');
}

export function removeFireflyAppQrQueries(queryClient: ReturnType<typeof useQueryClient>) {
    queryClient.removeQueries({ queryKey: LINK_INFO_QUERY_KEY });
    queryClient.removeQueries({ queryKey: OTP_QUERY_KEY });
}

interface FireflyAppQrLoginProps {
    enabled?: boolean;
    /** QR code size in px; the framed variant adds 24px around it */
    size?: number;
    /** framed: bordered card (the login modal). Light mode is black modules on white; dark mode flips to white on black. bare: the QR code alone with the Firefly logo in the middle (Figma /signup) */
    variant?: 'framed' | 'bare';
    /** on mobile web, open the app as soon as the link is ready instead of showing a button */
    autoOpenApp?: boolean;
    /** show the 6-digit pair code under the QR code; 'inline' keeps it on one line */
    showPairCode?: boolean | 'inline';
    /** the /signup step the mobile redirect page should come back to */
    returnStep?: SignupStep;
    onSuccess?: () => void;
    onCancel?: () => void;
    /** on mobile web, called right before the page hands the session over to the scan callback page */
    onLeave?: () => void;
}

/**
 * QR code (or, on mobile web, an "open app" action) that signs the desktop
 * session in through the Firefly mobile app. Headless: no modal chrome.
 */
export const FireflyAppQrLogin = memo(function FireflyAppQrLogin({
    enabled = true,
    size = 246,
    variant = 'framed',
    autoOpenApp = false,
    showPairCode = true,
    returnStep,
    onSuccess,
    onCancel,
    onLeave,
}: FireflyAppQrLoginProps) {
    const { t } = useLingui();
    const queryClient = useQueryClient();
    // the device is only known on the client; keep the server markup for the first render
    const isMobile = useMounted() && IS_MOBILE_DEVICE;
    const { data: otp, refetch: refetchOTP } = useQuery({
        queryKey: OTP_QUERY_KEY,
        queryFn() {
            return generateOTP();
        },
        enabled,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
        refetchOnMount: false,
    });

    const {
        isLoading,
        isRefetching,
        data: linkInfoData,
        refetch: refetchDesktopLinkInfo,
    } = useQuery({
        queryKey: LINK_INFO_QUERY_KEY,
        queryFn() {
            return getDesktopLinkInfo();
        },
        enabled,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
        refetchOnMount: true,
    });

    const [isInvalid, setIsInvalid] = useState(false);
    useEffect(() => {
        if (linkInfoData?.session) setIsInvalid(false);
    }, [linkInfoData?.session]);

    // a fresh session and pair code every time the QR code is shown again
    useEffect(() => {
        return () => removeFireflyAppQrQueries(queryClient);
    }, [queryClient]);

    // On a phone the scan callback page owns the session: it is the only poller, so this
    // component must not race it with a second login (see SchemaLink).
    const { loading: isSigning } = usePollingAppScanLogin(otp, linkInfoData?.session, {
        enabled: enabled && !IS_MOBILE_DEVICE,
        onSuccess,
        onCancel,
        onExpired() {
            setIsInvalid(true);
        },
    });

    const callbackURL = isMobile && linkInfoData && otp ? resolveScanCallbackURL(linkInfoData.session, otp) : null;
    const schemaURL = linkInfoData
        ? urlcat('firefly://account/scan/desktop-login', {
              session: linkInfoData.session,
              otp,
              // the app opens this once the user confirms or cancels (Android reads it today)
              callback_url: callbackURL ?? undefined,
          })
        : null;

    const loading = isLoading || isRefetching || isSigning;
    const bare = variant === 'bare';
    const frameSize = bare ? size : size + 24;

    return (
        <>
            {isMobile ? (
                linkInfoData && schemaURL && callbackURL ? (
                    <SchemaLink
                        session={linkInfoData.session}
                        url={schemaURL}
                        callbackURL={callbackURL}
                        auto={autoOpenApp}
                        returnStep={returnStep}
                        onLeave={onLeave}
                    />
                ) : (
                    <div className="flex h-[120px] w-full flex-col items-center justify-center">
                        <LoadingIcon />
                    </div>
                )
            ) : (
                <ClickableButton
                    className={cn(
                        'relative flex items-center justify-center',
                        bare ? '' : 'rounded-2xl border border-line bg-white text-black dark:bg-black dark:text-white',
                    )}
                    style={{ width: frameSize, height: frameSize }}
                    aria-label={t`Refresh QR code`}
                    onClick={async () => {
                        await refetchDesktopLinkInfo();
                        await refetchOTP();
                        setIsInvalid(false);
                    }}
                >
                    {!loading && schemaURL ? (
                        <QRCode
                            value={schemaURL}
                            size={size}
                            // the logo covers ~6% of the bare code; M-level correction tolerates 15%
                            level={bare ? 'M' : 'L'}
                            // signup stays black-on-white; the modal follows the text color so dark mode inverts
                            bgColor={bare ? '#FFFFFF' : 'transparent'}
                            fgColor={bare ? '#000000' : 'currentColor'}
                            className={cn({
                                'blur-md': isInvalid,
                            })}
                        />
                    ) : null}
                    {bare && !loading && !isInvalid && schemaURL ? (
                        <span
                            aria-hidden
                            className="absolute flex items-center justify-center rounded-lg bg-white"
                            style={{ width: size / 4, height: size / 4 }}
                        >
                            <FireflyLogo width={size / 6} height={(size / 6) * (31 / 24)} />
                        </span>
                    ) : null}
                    {loading ? (
                        <div
                            className={cn(
                                'absolute inset-0 flex flex-col items-center justify-center text-center text-xs',
                                bare ? 'text-black' : 'text-current',
                            )}
                        >
                            {isSigning ? (
                                <span className="mb-2">
                                    <Trans>Signing in...</Trans>
                                </span>
                            ) : null}
                            <LoadingIcon />
                        </div>
                    ) : isInvalid ? (
                        <ReloadIcon className="absolute inset-0 m-auto text-white" width={80} height={80} />
                    ) : null}
                </ClickableButton>
            )}
            {showPairCode === 'inline' ? (
                <div className="flex items-center justify-center gap-2 leading-6">
                    <Trans>Pair code</Trans>
                    <span className="text-base font-bold text-[#171717]">{otp}</span>
                </div>
            ) : showPairCode ? (
                <div className="align-center flex w-full flex-col justify-center">
                    <div className="leading-6">
                        <Trans>Ensure the pair code matches</Trans>
                    </div>
                    <div className="h-6 text-lg font-bold leading-6">{otp}</div>
                </div>
            ) : null}
        </>
    );
});

function SchemaLink({
    session,
    url,
    callbackURL,
    auto,
    returnStep,
    onLeave,
}: {
    session: string;
    url: string;
    callbackURL: string;
    auto: boolean;
    returnStep?: SignupStep;
    onLeave?: () => void;
}) {
    const router = useRouter();
    const [opening, setOpening] = useState(false);

    const openApp = async () => {
        setOpening(true);
        rememberSignupReturnStep(returnStep);
        rememberScanLoginIntent(session);
        await openAppSchemes({
            [DeviceType.IOS]: url,
            [DeviceType.Android]: url,
        });
        // Hand the session over to the callback page and close any modal around the QR code
        // first, so the page is the only poller and the signup flow sees a plain dismiss, not
        // a login.
        onLeave?.();
        router.replace(callbackURL);
    };

    useMount(() => {
        if (auto) void openApp();
    });

    if (auto || opening) {
        return (
            <div className="align-center flex h-[120px] flex-col items-center justify-center text-center">
                <LoadingIcon />
                <span className="mt-2">
                    <Trans>Please confirm login in the app</Trans>
                </span>
            </div>
        );
    }

    return (
        <ClickableButton
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[#171717] text-base font-medium text-white"
            onClick={openApp}
        >
            <Trans>Open Firefly App</Trans>
        </ClickableButton>
    );
}
