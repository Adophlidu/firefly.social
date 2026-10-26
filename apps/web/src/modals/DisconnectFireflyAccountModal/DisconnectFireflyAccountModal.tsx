'use client';

import { SORTED_THIRD_PARTY_SOURCES } from '@dimensiondev/constants/computed';
import type { ThirdPartySource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { ProfileInList } from '#/components/Login/ProfileInList.js';
import { queryClient } from '#/configs/queryClient.js';
import { enqueueErrorMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveConnectionPlatform } from '#/helpers/resolveConnectionPlatform.js';
import { useFireflyAccountAvatar } from '#/hooks/useFireflyAccountAvatar.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type {
    DisconnectFireflyAccountModalProps,
    DisconnectFireflyAccountModalRefType,
} from '#/modals/DisconnectFireflyAccountModal/refs.js';
import { disconnectAccount } from '#/providers/firefly/endpoint/disconnectAccount.js';
import { captureAccountDisconnectEvent } from '#/providers/telemetry/captureAccountEvent.js';
import { removeAccountByProfileId } from '#/services/account.js';

interface Props {
    ref: React.Ref<DisconnectFireflyAccountModalRefType>;
}

export function DisconnectFireflyAccountModal({ ref }: Props) {
    const [props, setProps] = useState<DisconnectFireflyAccountModalProps | void>();
    const account = props?.account;
    const avatar = useFireflyAccountAvatar();
    const [open, dispatch] = useSingletonModal(ref, {
        name: 'disconnect-firefly-account-modal',
        onOpen: (props) => setProps(props),
    });

    const [{ loading }, confirm] = useAsyncFn(async () => {
        try {
            if (!account) return;
            const source = account.profile.profileSource;
            await disconnectAccount(account.profile.profileId, resolveConnectionPlatform(source));
            await removeAccountByProfileId(source, account.profile.profileId);
            captureAccountDisconnectEvent(account);

            await queryClient.invalidateQueries({
                queryKey: ['allConnections'],
            });

            await queryClient.invalidateQueries({
                queryKey: ['profiles', source],
            });

            enqueueSuccessMessage(<Trans>Disconnected from your social graph</Trans>);
            dispatch?.close();
        } catch (error) {
            if (error instanceof Error && error.message.includes('Please leave at least 1 account')) {
                enqueueErrorMessage(
                    t`Failed to disconnect. Please leave at least 1 account or wallet address connected to keep your immersive experience in Firefly.`,
                    { error },
                );
            } else {
                enqueueMessageFromError(error, <Trans>Failed to disconnect.</Trans>);
            }
            throw error;
        }
    }, [account, dispatch]);

    const isThirdPartyAccount =
        !!account?.profile && SORTED_THIRD_PARTY_SOURCES.includes(account.profile.profileSource as ThirdPartySource);

    return (
        <Modal
            open={open}
            onClose={() => dispatch?.close()}
            title={<Trans>Disconnect</Trans>}
            enableClose
            className="w-[320px] max-w-[clamp(386px,90vw,95vw)] bg-bgModal dark:bg-bgModal md:w-[355px]"
            panelClassName="flex flex-col gap-2 px-0 pb-6 pt-0"
        >
            <div className="flex flex-col gap-2">
                <div className="px-6 text-medium font-medium leading-normal text-lightMain">
                    {isThirdPartyAccount ? (
                        <Trans>Confirm to disconnect this account from Firefly’s social graph?</Trans>
                    ) : (
                        <Trans>
                            Confirm to disconnect this account and related wallets from Firefly’s social graph?
                        </Trans>
                    )}
                </div>
                <menu className="flex flex-col gap-3 px-6 pb-3 pt-2">
                    {account ? (
                        <div className="rounded-lg border border-line px-3 py-2">
                            <ProfileInList
                                key={account.profile.profileId}
                                selected
                                selectable={false}
                                profile={account.profile}
                                profileAvatarProps={{
                                    enableSourceIcon: !isThirdPartyAccount,
                                    enableDefaultAvatar: true,
                                    fallbackUrl: avatar,
                                }}
                            />
                        </div>
                    ) : null}
                </menu>
            </div>
            <ClickableButton
                className={cn(
                    'mx-6 flex h-10 min-h-10 flex-1 items-center justify-center rounded-full bg-commonDanger py-2 font-bold text-white',
                )}
                disabled={loading}
                onClick={() => confirm()}
            >
                {loading ? <LoadingIcon size="md" /> : <Trans>Confirm</Trans>}
            </ClickableButton>
        </Modal>
    );
}
