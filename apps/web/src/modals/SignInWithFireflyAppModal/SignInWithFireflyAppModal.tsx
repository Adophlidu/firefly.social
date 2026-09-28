'use client';

import { useRouter } from '@bprogress/next';
import ReloadIcon from '@dimensiondev/assets/reload.svg';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { useMount } from '@dimensiondev/hooks/useMount';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { classNames } from '@dimensiondev/utils/classNames';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memo, useCallback, useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import urlcat from 'urlcat';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { Link } from '#/esm/Link.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { openAppSchemes } from '#/helpers/openAppSchemes.js';
import { resolveScanCallbackURL } from '#/helpers/resolveScanCallbackURL.js';
import { usePollingAppScanLogin } from '#/hooks/usePollingAppScanLogin.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { SignInWithFireflyAppModalRefType } from '#/modals/SignInWithFireflyAppModal/refs.js';
import { getDesktopLinkInfo } from '#/providers/firefly/endpoint/getDesktopLinkInfo.js';
import { DeviceType } from '#/types/device.js';

interface Props {
    ref: React.Ref<SignInWithFireflyAppModalRefType>;
}

function generateOTP() {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const number = array[0] % 1000000;
    return number.toString().padStart(6, '0');
}

export const SignInWithFireflyAppModal = memo(function SignInWithFireflyAppModal({ ref }: Props) {
    const [open, dispatch] = useSingletonModal(ref, { name: 'sign-in-with-firefly-app-modal' });
    const queryClient = useQueryClient();
    const onClose = useCallback(async () => {
        dispatch?.close();
        await delay(300);
        queryClient.removeQueries({ queryKey: ['desktop-link-info-session'] });
        queryClient.removeQueries({ queryKey: ['sign-in-with-firefly-app-otp'] });
    }, [dispatch, queryClient]);

    return (
        <Modal size="md" title={<Trans>Sign in via Firefly App</Trans>} enableClose onClose={onClose} open={open}>
            <div className="relative rounded-[12px] bg-lightBottom text-second transition-all dark:bg-darkBottom">
                <div className="flex w-full flex-col items-center space-y-3 text-xs">
                    <Content enabled={open} onClose={onClose} />
                </div>
            </div>
        </Modal>
    );
});

function Content({ enabled, onClose }: { enabled: boolean; onClose?: () => void }) {
    const { data: otp, refetch: refetchOTP } = useQuery({
        queryKey: ['sign-in-with-firefly-app-otp'],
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
        queryKey: ['desktop-link-info-session'],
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

    // On a phone the scan callback page owns the session: it is the only poller, so the
    // modal must not race it with a second login (see SchemaLink).
    const { loading: isSigning } = usePollingAppScanLogin(otp, linkInfoData?.session, {
        enabled: enabled && !IS_MOBILE_DEVICE,
        onSuccess() {
            enqueueSuccessMessage(<Trans>Your Firefly Account is now connected</Trans>);
            onClose?.();
        },
        onCancel: onClose,
        onExpired() {
            setIsInvalid(true);
        },
    });

    const callbackURL =
        IS_MOBILE_DEVICE && linkInfoData && otp ? resolveScanCallbackURL(linkInfoData.session, otp) : null;
    const schemaURL = linkInfoData
        ? urlcat('firefly://account/scan/desktop-login', {
              session: linkInfoData.session,
              otp,
              // the app opens this once the user confirms or cancels (Android reads it today)
              callback_url: callbackURL ?? undefined,
          })
        : null;

    const loading = isLoading || isRefetching || isSigning;

    return (
        <>
            {IS_MOBILE_DEVICE ? (
                schemaURL && callbackURL ? (
                    <SchemaLink url={schemaURL} callbackURL={callbackURL} onClose={onClose} />
                ) : (
                    <div className="align-center flex h-[270px] flex-col items-center justify-center">
                        <LoadingIcon />
                    </div>
                )
            ) : (
                <>
                    <p className="leading-4">
                        <Trans>
                            Scan the QR code with the{' '}
                            <Link
                                href={`${SITE_URL_OFFICIAL}/about`}
                                target="_blank"
                                className="font-bold text-highlight hover:underline"
                            >
                                Firefly mobile app
                            </Link>
                            <br />
                            or <b className="font-bold">Camera app</b> to sign in instantly
                        </Trans>
                    </p>
                    <div
                        className="relative flex size-[270px] items-center justify-center rounded-2xl bg-white shadow-primary"
                        onClick={async () => {
                            await refetchDesktopLinkInfo();
                            await refetchOTP();
                            setIsInvalid(false);
                        }}
                    >
                        {!loading && schemaURL ? (
                            <QRCode
                                value={schemaURL}
                                size={246}
                                className={classNames({
                                    'blur-md': isInvalid,
                                })}
                            />
                        ) : null}
                        {loading ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-xs text-black">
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
                    </div>
                </>
            )}
            <div className="align-center flex w-full flex-col justify-center">
                <div className="leading-6">
                    <Trans>Ensure the pair code matches</Trans>
                </div>
                <div className="h-6 text-lg font-bold leading-6">{otp}</div>
            </div>
        </>
    );
}

function SchemaLink({ url, callbackURL, onClose }: { url: string; callbackURL: string; onClose?: () => void }) {
    const router = useRouter();
    useMount(() => {
        void (async () => {
            await openAppSchemes({
                [DeviceType.IOS]: url,
                [DeviceType.Android]: url,
            });
            // Hand the session over to the callback page and close the modal first, so the
            // page is the only poller and the signup flow sees a plain dismiss, not a login.
            onClose?.();
            router.replace(callbackURL);
        })();
    });
    return (
        <div className="align-center flex h-[270px] flex-col items-center justify-center text-center">
            <LoadingIcon />
            <span className="mt-2">
                <Trans>Please confirm login in the app</Trans>
            </span>
        </div>
    );
}
