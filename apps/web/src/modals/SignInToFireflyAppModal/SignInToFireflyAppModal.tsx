'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { delay } from '@dimensiondev/utils/delay';
import { generateCryptoKey } from '@dimensiondev/utils/generateCryptoKey';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memo, useCallback, useState } from 'react';
import QRCode from 'react-qr-code';
import urlcat from 'urlcat';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { Link } from '#/esm/Link.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { usePollingSyncChannelStatus } from '#/hooks/usePollingSyncChannelStatus.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { SignInToFireflyAppModalRefType } from '#/modals/SignInToFireflyAppModal/refs.js';
import { confirmSyncChannel } from '#/providers/firefly/endpoint/confirmSyncChannel.js';
import { getDesktopSyncLinkInfo } from '#/providers/firefly/endpoint/getDesktopSyncLinkInfo.js';
import { captureSignInToAppClickEvent } from '#/providers/telemetry/captureSyncTokenEvent.js';
import { syncDesktopAccounts } from '#/services/syncDesktopAccounts.js';

interface Props {
    ref: React.Ref<SignInToFireflyAppModalRefType>;
}

export const SignInToFireflyAppModal = memo(function SignInToFireflyAppModal({ ref }: Props) {
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'sign-in-to-firefly-app-modal',
    });
    const queryClient = useQueryClient();
    const onClose = useCallback(async () => {
        dispatch?.close();
        await delay(300);
        queryClient.removeQueries({ queryKey: ['desktop-sync-link-info-session'] });
    }, [dispatch, queryClient]);

    return (
        <Modal size="md" title={<Trans>Sign in within Firefly App</Trans>} enableClose onClose={onClose} open={open}>
            <div className="relative rounded-xl bg-bgModal text-second transition-all">
                <div className="flex w-full flex-col items-center space-y-3 text-xs">
                    <Content enabled={open} onClose={onClose} />
                </div>
            </div>
        </Modal>
    );
});

function Content({ enabled, onClose }: { enabled: boolean; onClose?: () => void }) {
    const [cryptoKey, setCryptoKey] = useState(generateCryptoKey);
    // Bumped with each new key; the key itself encrypts the synced accounts and stays out of the query key.
    const [keyGeneration, setKeyGeneration] = useState(0);
    const regenerateCryptoKey = () => {
        setCryptoKey(generateCryptoKey);
        setKeyGeneration((x) => x + 1);
    };
    const [invalidMap, setInvalidMap] = useState<Record<string, boolean>>({});

    const {
        isLoading,
        isRefetching,
        data: linkInfoData,
        refetch: refetchDesktopLinkInfo,
    } = useQuery({
        queryKey: ['desktop-sync-link-info-session', keyGeneration],
        queryFn() {
            return getDesktopSyncLinkInfo();
        },
        enabled,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
        refetchOnMount: true,
    });

    const session = linkInfoData?.session;
    const isInvalid = session ? invalidMap[session] : false;

    const [{ loading: isUploading }, confirmAndUpload] = useAsyncFn(async () => {
        if (!session || !cryptoKey) return;

        await syncDesktopAccounts(session, cryptoKey);

        onClose?.();
    }, [session, cryptoKey, onClose]);

    const [{ loading: isCanceling }, handleCancel] = useAsyncFn(async () => {
        if (!session) return;

        await confirmSyncChannel(session, 'cancel');
        regenerateCryptoKey();
        refetchDesktopLinkInfo();
    }, [refetchDesktopLinkInfo, session]);

    usePollingSyncChannelStatus({
        enabled,
        session: linkInfoData?.session,
        async onScanned() {
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Sign in Confirmation</Trans>,
                variant: 'normal',
                content: (
                    <div className="mb-3 mt-4 text-center text-sm font-normal leading-[18px] text-[rgba(70,70,70,0.8)] dark:text-secondary">
                        <Trans>
                            Your account is requesting to sign in to mobile. Please confirm that the device is with you
                            and that it is you who is signing in
                        </Trans>
                    </div>
                ),
                enableCancelButton: true,
                enableCloseButton: false,
            });
            if (confirmed) {
                captureSignInToAppClickEvent();

                try {
                    await confirmAndUpload();
                } catch (error) {
                    enqueueMessageFromError(error, t`Failed to sign in on mobile. Please try again.`);
                }
            } else {
                handleCancel();
            }
        },
        onExpired() {
            if (session) setInvalidMap((x) => ({ ...x, [session]: true }));
        },
    });

    const schemaURL = linkInfoData
        ? urlcat('firefly://account/scan/desktop-sync', {
              session: linkInfoData.session,
              cryptoKey,
          })
        : null;

    const loading = isLoading || isRefetching || isUploading || isCanceling;

    return (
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
                    to sign in directly within the app.
                </Trans>
            </p>
            <div
                className="relative flex size-[270px] items-center justify-center rounded-2xl bg-white text-black shadow-primary dark:bg-black dark:text-white"
                onClick={async () => {
                    await refetchDesktopLinkInfo();
                    regenerateCryptoKey();
                }}
            >
                {!loading && schemaURL ? (
                    <QRCode
                        value={schemaURL}
                        size={246}
                        bgColor="transparent"
                        fgColor="currentColor"
                        className={cn({
                            'blur-md': isInvalid,
                        })}
                    />
                ) : null}
                {loading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-xs text-current">
                        <LoadingIcon />
                    </div>
                ) : isInvalid ? (
                    <ReloadIcon className="absolute inset-0 m-auto text-white" width={80} height={80} />
                ) : null}
            </div>
            <div className="align-center flex w-full flex-col justify-center">
                <div className="leading-6">
                    <Trans>Note: X desktop login is currently unavailable on mobile.</Trans>
                </div>
            </div>
        </>
    );
}
