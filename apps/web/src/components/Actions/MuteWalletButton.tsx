'use client';

import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { useMutation } from '@tanstack/react-query';
import type { Address } from 'viem';

import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import { captureMuteEvent } from '#/providers/telemetry/captureMuteEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

interface Props extends Omit<ClickableButtonProps, 'children'> {
    handleOrEnsOrAddress: string;
    address: Address;
    isMuted?: boolean;
}

export function MuteWalletButton({
    handleOrEnsOrAddress: rawHandleOrEnsOrAddress,
    address,
    isMuted,
    ref,
    onClick,
    ...rest
}: Props) {
    const handleOrEnsOrAddress = isValidAddress(rawHandleOrEnsOrAddress, false)
        ? formatAddress(rawHandleOrEnsOrAddress, 4, undefined, false)
        : rawHandleOrEnsOrAddress;
    const isLogin = useIsLogin();
    const mutation = useMutation({
        mutationFn: async () => {
            if (isMuted) {
                const result = await fireflyWalletProvider.unblockWallet(address);
                queryClient.setQueryData(['address-is-muted', address.toLowerCase()], false);
                captureMuteEvent(EventId.UNMUTE_SUCCESS, address);
                enqueueSuccessMessage(<Trans>Unmuted {handleOrEnsOrAddress}.</Trans>);
                return result;
            } else {
                const result = await fireflyWalletProvider.blockWallet(address);
                queryClient.setQueryData(['address-is-muted', address.toLowerCase()], true);
                enqueueSuccessMessage(<Trans>Muted {handleOrEnsOrAddress}.</Trans>);
                captureMuteEvent(EventId.MUTE_SUCCESS, address);
                return result;
            }
        },
    });
    return (
        <MenuButton
            {...rest}
            onClick={async (event) => {
                onClick?.(event);

                if (!isLogin) {
                    openLoginModalWithGuard();
                    return;
                }
                if (!isMuted) {
                    const confirmed = await openAndWaitForCloseConfirmModal({
                        title: <Trans>Mute {handleOrEnsOrAddress}</Trans>,
                        variant: 'normal',
                        content: (
                            <div className="text-main">
                                <Trans>All activities from {handleOrEnsOrAddress} will be hidden from you</Trans>
                            </div>
                        ),
                    });
                    if (!confirmed) return;
                }
                await mutation.mutateAsync();
            }}
            ref={ref}
        >
            {mutation.isPending ? (
                <LoadingIcon size="md" className="mx-1" />
            ) : isMuted ? (
                <VolumeIcon width={18} height={18} />
            ) : (
                <VolumeOffIcon width={18} height={18} />
            )}
            <span className="font-bold leading-[22px] text-main">
                {isMuted ? <Trans>Unmute {handleOrEnsOrAddress}</Trans> : <Trans>Mute {handleOrEnsOrAddress}</Trans>}
            </span>
        </MenuButton>
    );
}
