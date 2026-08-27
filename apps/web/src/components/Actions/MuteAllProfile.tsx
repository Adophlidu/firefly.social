'use client';

import MuteIcon from '@dimensiondev/assets/mute.svg';
import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { formatAddress } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';
import type { Address } from 'viem';

import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { setProfileActionStatus } from '#/decorators/setProfileActionStatus.js';
import { setWalletBlockStatus } from '#/decorators/SetQueryDataForBlockWallet.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';
import { useEnsName } from '#/hooks/useEnsName.js';
import { useFireflyIdentity } from '#/hooks/useFireflyIdentity.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { isProfileMutedAll } from '#/providers/firefly/endpoint/isProfileMutedAll.js';
import { muteProfileAll } from '#/providers/firefly/endpoint/muteProfileAll.js';
import { captureMuteEvent } from '#/providers/telemetry/captureMuteEvent.js';
import type { FireflyIdentity } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { muteAllSocialProfiles } from '#/services/muteAllSocialProfiles.js';

interface MuteAllProfileBaseProps extends HTMLProps<'button'> {
    identity: FireflyIdentity;
    handleOrEnsOrAddress: string;
    muting?: boolean;
    onClose?(): void;
}

function waitForConfirmation() {
    return openAndWaitForCloseConfirmModal({
        title: <Trans>Mute all</Trans>,
        content: (
            <p className="text-lightMain">
                <Trans>All posts and activities from this user will be hidden from you</Trans>
            </p>
        ),
        variant: 'normal',
    });
}

function MuteAllProfileBase({ identity, onClose, className }: MuteAllProfileBaseProps) {
    const isLogin = useIsLogin();
    const [{ loading }, handleMuteAll] = useAsyncFn(async () => {
        try {
            onClose?.();
            const confirmed = await waitForConfirmation();
            if (!confirmed) return;
            const source = identity.source;
            if (!isProfilePageSource(source)) return;
            const isMutedAll = await isProfileMutedAll(source, identity.id);
            if (!isMutedAll) {
                await muteProfileAll(identity);

                const mutedIdentities = await muteAllSocialProfiles(identity);
                const relationships = [...mutedIdentities, { snsId: identity.id, snsPlatform: identity.source }];

                relationships.forEach(({ snsId, snsPlatform }) => {
                    const source = resolveSourceFromUrl(snsPlatform);
                    const platformId = source === Source.Farcaster && typeof snsId === 'number' ? `${snsId}` : snsId;
                    queryClient.setQueryData(['profile', 'mute-all', source, platformId], true);

                    if (source === Source.Wallet) {
                        setWalletBlockStatus(snsId, true);
                    } else {
                        setProfileActionStatus(narrowToSocialSource(source), platformId, true, 'mute');
                    }
                });
            }
            enqueueSuccessMessage(<Trans>All wallets and accounts are muted.</Trans>);
            captureMuteEvent(EventId.MUTE_ALL_SUCCESS, identity);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to mute all wallets and accounts.</Trans>);
            throw error;
        }
    }, [identity, onClose]);

    if (!isLogin) return null;

    return (
        <MenuButton onClick={handleMuteAll} disabled={loading} className={className}>
            {loading ? <LoadingIcon size={18} /> : <MuteIcon width={18} height={18} />}
            <span className="font-bold leading-[22px] text-main">
                <Trans>Mute all</Trans>
            </span>
        </MenuButton>
    );
}

export const MuteAllByProfile = memo<{
    profile: Profile;
    onClose: MuteAllProfileBaseProps['onClose'];
    className?: MuteAllProfileBaseProps['className'];
}>(function MuteAllByProfile({ profile, onClose, className }) {
    const identity = useFireflyIdentity(profile.source, profile.profileId);
    return (
        <MuteAllProfileBase
            identity={identity}
            handleOrEnsOrAddress={`@${profile.handle}`}
            muting={profile.viewerContext?.muting}
            onClose={onClose}
            className={className}
        />
    );
});

export const MuteAllByWallet = memo<{
    address: Address;
    handle?: string;
    onClose: MuteAllProfileBaseProps['onClose'];
    className?: MuteAllProfileBaseProps['className'];
}>(function MuteAllByWallet({ address, handle, onClose, className }) {
    const identity = useFireflyIdentity(Source.Wallet, address);
    const { data: ens } = useEnsName(address);

    return (
        <MuteAllProfileBase
            identity={identity}
            handleOrEnsOrAddress={handle?.replace('@', '') || ens || formatAddress(address, 4)}
            onClose={onClose}
            className={className}
        />
    );
});
