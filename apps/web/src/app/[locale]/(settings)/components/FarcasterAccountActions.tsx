'use client';

import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openRecoveryPhraseModal } from '#/controllers/openRecoveryPhraseModal.js';
import { openVerifiedAddressModal } from '#/controllers/openVerifiedAddressModal.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props {
    profile: Profile;
    isCustodyWallet: boolean;
}

export const FarcasterAccountActions = memo<Props>(function FarcasterAccountActions({ profile, isCustodyWallet }) {
    return (
        <MoreActionMenu
            menuButton={
                <Tooltip content={<Trans>More</Trans>} placement="top">
                    <HeadlessMenuButton
                        aria-label={t`More`}
                        className="rounded p-1 outline-none hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-highlight"
                    >
                        <MoreIcon width={20} height={20} className="size-5 shrink-0" />
                    </HeadlessMenuButton>
                </Tooltip>
            }
            loginRequired={false}
        >
            <MenuGroup>
                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            onClick={() => {
                                openVerifiedAddressModal({
                                    fid: profile.profileId,
                                });
                                close();
                            }}
                        >
                            <span className="flex items-center gap-2 font-bold leading-[22px] text-main">
                                <WalletIcon className="size-[18px]" />
                                <Trans>Verified addresses</Trans>
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>
                {isCustodyWallet ? (
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                onClick={() => {
                                    close();
                                    openRecoveryPhraseModal({
                                        fid: profile.profileId,
                                    });
                                }}
                            >
                                <span className="flex items-center gap-2 font-bold leading-[22px] text-main">
                                    <KeyIcon className="size-[18px]" />
                                    <Trans>Export recovery phrase</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );
});
