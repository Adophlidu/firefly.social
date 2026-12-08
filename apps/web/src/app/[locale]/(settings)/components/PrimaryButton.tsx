'use client';

import type { ConnectionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum, formatAddressSolana } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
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
            enqueueSuccessMessage(<Trans>Set @{getProfileDisplayHandle(profile)} as primary account</Trans>);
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
    }, [platformId, platform, queryClient, profile]);

    return (
        <Tooltip content={tooltipContent} placement="top">
            <ClickableButton
                aria-label={
                    profile
                        ? isDefault
                            ? t`Primary account`
                            : t`Set as primary account`
                        : isDefault
                          ? t`Primary wallet`
                          : t`Set as primary wallet`
                }
                touchTarget
                className={cn('size-5 shrink-0', {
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
                    <LoadingIcon size="md" />
                ) : isDefault ? (
                    <StarIcon variant="filled" width={20} height={20} className="shrink-0 text-warn" />
                ) : (
                    <StarIcon width={20} height={20} className="shrink-0 text-second" />
                )}
            </ClickableButton>
        </Tooltip>
    );
}
