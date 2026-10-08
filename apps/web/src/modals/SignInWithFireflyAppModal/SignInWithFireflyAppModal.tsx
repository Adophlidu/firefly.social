'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { Modal } from '@dimensiondev/ui/Modal';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo, useCallback } from 'react';

import { FireflyAppQrLogin, removeFireflyAppQrQueries } from '#/components/Login/FireflyAppQrLogin.js';
import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { Link } from '#/esm/Link.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { SignInWithFireflyAppModalRefType } from '#/modals/SignInWithFireflyAppModal/refs.js';

interface Props {
    ref: React.Ref<SignInWithFireflyAppModalRefType>;
}

export const SignInWithFireflyAppModal = memo(function SignInWithFireflyAppModal({ ref }: Props) {
    const [open, dispatch] = useSingletonModal(ref, { name: 'sign-in-with-firefly-app-modal' });
    const queryClient = useQueryClient();
    const onClose = useCallback(async () => {
        dispatch?.close();
        await delay(300);
        removeFireflyAppQrQueries(queryClient);
    }, [dispatch, queryClient]);

    return (
        <Modal size="md" title={<Trans>Sign in via Firefly App</Trans>} enableClose onClose={onClose} open={open}>
            <div className="relative rounded-[12px] bg-lightBottom text-second transition-all dark:bg-darkBottom">
                <div className="flex w-full flex-col items-center space-y-3 text-xs">
                    {IS_MOBILE_DEVICE ? null : (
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
                    )}
                    <FireflyAppQrLogin
                        enabled={open}
                        autoOpenApp
                        onSuccess={() => {
                            enqueueSuccessMessage(<Trans>Your Firefly Account is now connected</Trans>);
                            onClose();
                        }}
                        onCancel={onClose}
                        onLeave={onClose}
                    />
                </div>
            </div>
        </Modal>
    );
});
