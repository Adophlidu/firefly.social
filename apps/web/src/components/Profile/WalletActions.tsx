'use client';

import { NetworkType, Source, WalletProfileDataSource } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import urlcat from 'urlcat';

import { AskChatButton } from '#/components/AskChatButton.js';
import { NoSSR } from '#/components/NoSSR.js';
import { WatchButton } from '#/components/Profile/WatchButton.js';
import { isMPCWallet } from '#/helpers/isMPCWallet.js';
import { openWindow } from '#/helpers/openWindow.js';
import { walletToChatClientTool } from '#/helpers/toChatClientTool.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * The wallet's primary action; the More menu lives in the title bar (ProfileTopBar).
 * `compact` keeps only the primary button, for the sticky title bar.
 */
export function WalletActions({ profile, compact = false }: { profile: WalletProfile; compact?: boolean }) {
    const isMyWallets = useIsMyRelatedProfile(Source.Wallet, profile.address);
    const isMedium = useIsMedium();

    if (isMyWallets && isMPCWallet(profile)) {
        const type = isValidAddressEthereum(profile.address)
            ? NetworkType.Ethereum
            : isValidAddressSolana(profile.address, false)
              ? NetworkType.Solana
              : undefined;
        return (
            <ClickableButton
                onClick={() => {
                    if (!profile.dataSource) return;

                    switch (profile.dataSource) {
                        case WalletProfileDataSource.Particle:
                            openWindow(urlcat(SITE_URL, '/particle-recovery', { type }));
                            break;
                        case WalletProfileDataSource.Privy:
                            useGlobalState.getState().updateFireflyWalletIsOpen(true);
                            break;
                        default:
                            safeUnreachable(profile.dataSource);
                    }
                }}
                className="ml-auto mr-1 flex h-8 min-w-[100px] items-center justify-center rounded-lg bg-highlight px-2 text-medium font-semibold text-primaryBottom transition-all hover:opacity-80 dark:text-main"
            >
                <Trans>Open</Trans>
            </ClickableButton>
        );
    }
    if (isMyWallets) return null;

    if (profile.hacked)
        return (
            <ActionButton variant="danger" size="sm" className="ml-auto cursor-default">
                <Trans>Hack / Phish</Trans>
            </ActionButton>
        );

    return (
        <NoSSR>
            <WatchButton
                className="ml-auto mr-1 max-md:min-w-[50px]"
                watchButtonClassName="!bg-highlight dark:text-main"
                watchingButtonClassName="!text-highlight"
                address={profile.address}
                ens={profile.primary_ens ?? undefined}
                variant={isMedium ? 'text' : 'icon'}
            />
            {compact ? null : (
                <AskChatButton
                    kind="wallet"
                    getTool={() => walletToChatClientTool(profile.address)}
                    className="mr-1"
                    buttonClassName="bg-primaryBottom dark:bg-white dark:bg-opacity-[0.08]"
                />
            )}
        </NoSSR>
    );
}
