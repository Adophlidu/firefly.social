'use client';

import StarFilledIcon from '@dimensiondev/assets/star-filled.svg';
import StarOutlineIcon from '@dimensiondev/assets/star-outline.svg';
import type { ConnectionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddressEthereum, formatAddressSolana } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function PrimaryButton({
    platform,
    isDefault,
    platformId,
    tooltipContent,
    profile,
    disabled,
}: {
    platform: ConnectionPlatform;
    platformId: string | number;
    isDefault?: boolean;
    tooltipContent: ReactNode;
    profile?: Profile;
    disabled?: boolean;
}) {
    const queryClient = useQueryClient();
    const [{ loading }, onSetPrimary] = useAsyncFn(async () => {
        await fireflyWalletProvider.updateDefaultConnection(platformId, platform);
        await queryClient.refetchQueries({ queryKey: ['all-profiles'] });
        await queryClient.refetchQueries({ queryKey: ['allConnections'] });
        if (profile?.handle) {
            enqueueSuccessMessage(<Trans>Set @{profile.handle} as primary account</Trans>);
            return;
        }
        if (typeof platformId === 'string') {
            if (isValidAddressEthereum(platformId)) {
                const formattedAddress = formatAddressEthereum(platformId, 4);
                enqueueSuccessMessage(<Trans>Set {formattedAddress} as primary EVM wallet</Trans>);
                return;
            }
            if (isValidAddressSolana(platformId)) {
                const formattedAddress = formatAddressSolana(platformId, 4);
                enqueueSuccessMessage(<Trans>Set {formattedAddress} as primary Solana wallet</Trans>);
                return;
            }
        }
    }, [platformId, platform, queryClient, profile?.handle]);

    return (
        <Tooltip content={tooltipContent} placement="top">
            <ClickableButton
                className={classNames('size-5 shrink-0', {
                    'cursor-pointer': !isDefault && !disabled,
                    '!opacity-40': !!disabled,
                })}
                disabled={loading || disabled}
                onClick={() => {
                    if (isDefault || disabled) return;
                    onSetPrimary();
                }}
            >
                {loading ? (
                    <LoadingIcon size={20} />
                ) : isDefault ? (
                    <StarFilledIcon width={20} height={20} className="shrink-0 text-warn" />
                ) : (
                    <StarOutlineIcon width={20} height={20} className="shrink-0 text-second" />
                )}
            </ClickableButton>
        </Tooltip>
    );
}
