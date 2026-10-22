'use client';

import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { skipToken, useQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';
import { useConnection } from 'wagmi';

import { STALE_TIMES } from '#/constants/query.js';
import { openAndWaitForCloseAddLensManagerModal } from '#/controllers/openAddLensManagerModal.js';
import { enqueueErrorMessage, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { usePrivyAddresses } from '#/hooks/usePrivyAddresses.js';
import { logger } from '#/libs/Logger.js';
import { createMemorySessionClient } from '#/providers/lens/createMemorySessionClient.js';
import { ensureLensResultSync } from '#/providers/lens/ensureLensResultSync.js';
import { getProfilesByAddress } from '#/providers/lens/getProfilesByAddress.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

interface Props {
    profile: Profile;
}

export const LensAccountActions = memo<Props>(function LensAccountActions({ profile }) {
    const connection = useConnection();
    const lensAccounts = useLensProfileStore.getState().accounts;
    const currentProfile = useLensProfileStore.getState().currentProfile;
    const { evm: privyEvm } = usePrivyAddresses();

    const account = useMemo(
        () => lensAccounts.find((account) => isSameProfile(account.profile, profile)),
        [lensAccounts, profile],
    );

    const disabled = !account || !privyEvm;

    const { data, isLoading, isRefetching } = useQuery({
        queryKey: [Source.Lens, 'profiles', privyEvm?.toLowerCase()],
        enabled: !disabled,
        staleTime: STALE_TIMES.MINUTE_5,

        queryFn: !privyEvm ? skipToken : () => getProfilesByAddress(privyEvm),
    });
    const { data: signerAddress, isLoading: isLoadingSigner } = useQuery({
        queryKey: [Source.Lens, 'signer', account?.session.profileId],
        staleTime: 0,
        enabled: !disabled,
        queryFn: !account
            ? skipToken
            : async () => {
                  const sessionClient = await createMemorySessionClient(account.session as LensSession);
                  const user = ensureLensResultSync(sessionClient.getAuthenticatedUser());
                  return user?.signer ?? null;
              },
    });

    const isSessionValid = useMemo(() => {
        if (!signerAddress || !profile.ownedBy?.address) return true;

        return isSameEthereumAddress(signerAddress, profile.ownedBy.address);
    }, [profile.ownedBy?.address, signerAddress]);
    const [{ loading }, onMoreButtonClick] = useAsyncFn(async () => {
        const lastSession = account?.session as LensSession | undefined;
        if (!privyEvm || !lastSession) return;

        if (!isSessionValid) {
            enqueueWarningMessage(
                <Trans>
                    Please re-login this account with owner wallet
                    {profile.ownedBy?.address ? `(${formatAddressEthereum(profile.ownedBy?.address, 4)})` : ''} to
                    continue using more features.
                </Trans>,
            );
        }

        const isCurrentProfile = isSameProfile(currentProfile, profile);
        const sessionClient = isCurrentProfile
            ? undefined
            : await runInSafeAsync(() => createMemorySessionClient(lastSession));

        try {
            if (!isCurrentProfile && !sessionClient) throw new Error('Failed to create session client.');

            const result = await openAndWaitForCloseAddLensManagerModal({
                manager: privyEvm,
                sessionClient,
                session: isCurrentProfile ? undefined : lastSession,
                profile,
            });
            if (result) {
                enqueueSuccessMessage(<Trans>Successfully bound Lens manager.</Trans>);
            }
        } catch (error) {
            enqueueErrorMessage(<Trans>Failed to bind Lens manager, please try again later.</Trans>, { error });
        } finally {
            if (sessionClient && account) {
                // update session if updated
                try {
                    const credentials = ensureLensResultSync(sessionClient.getCredentials());
                    if (credentials && credentials.accessToken !== lastSession.token) {
                        const now = Date.now();
                        const newSession = new LensSession(
                            lastSession.profileId,
                            credentials.accessToken,
                            now,
                            now + SEVEN_DAYS,
                            credentials.refreshToken,
                            lastSession.address ?? ETH_ZERO_ADDRESS,
                            credentials.idToken,
                        );
                        useLensProfileStore.getState().addAccount(
                            {
                                ...account,
                                session: newSession,
                            },
                            false,
                        );
                    }
                } catch {}
            }
        }
    }, [profile, privyEvm, account, currentProfile, isSessionValid]);

    const isAlreadyBound = data?.some((x) => isSameProfile(x, profile));
    logger.info('[Lens Account Actions]: ', {
        isAlreadyBound,
        disabled,
        signerAddress,
        connectionAddress: connection.address,
    });

    if (disabled || isLoading || isRefetching || isLoadingSigner || isAlreadyBound || !isSessionValid) return null;

    return (
        <IconButton
            icon={MoreIcon}
            label={t`Lens Auto login`}
            loading={loading}
            iconProps={{ className: 'text-second' }}
            onClick={onMoreButtonClick}
        />
    );
});
