import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import { useConnection } from 'wagmi';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { handleOperationWithLensChain } from '#/providers/lens/handleOperationWithLensChain.js';
import { addLensAccountManager } from '#/providers/lens/lensAccountManagerApi.js';
import { createLensTransactionWaiter } from '#/providers/lens/lensTransactionApi.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { captureLensBindManagerEvent } from '#/providers/telemetry/captureLensEvent.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

interface Props {
    manager: string;
    profile: Profile;
    session?: LensSession;
    onFinished?: (status: boolean) => void;
    onLoadingChange?: (loading: boolean) => void;
}

function persistRefreshedLensSession(profile: Profile, session: LensSession) {
    const state = useLensProfileStore.getState();
    const account = state.accounts.find((x) => isSameProfile(x.profile, profile));
    if (!account) return;

    const updatedAccount = { ...account, session };
    if (state.currentProfile && isSameProfile(state.currentProfile, profile)) {
        state.updateCurrentAccount(updatedAccount);
    } else {
        state.updateAccounts(state.accounts.map((x) => (isSameProfile(x.profile, profile) ? updatedAccount : x)));
    }
}

export const AddLensManagerModalContent = memo<Props>(function AddLensManagerModalContent({
    manager,
    profile,
    session,
    onFinished,
    onLoadingChange,
}) {
    const connection = useConnection();
    const isOwnerConnected =
        connection.isConnected && isSameEthereumAddress(connection.address, profile.ownedBy?.address);

    const [{ loading }, bindManager] = useAsyncFn(async () => {
        if (!isOwnerConnected) {
            openWalletConnectModal();
            onFinished?.(false);
            return;
        }

        try {
            onLoadingChange?.(true);

            const onSessionRefreshed = session
                ? (refreshedSession: LensSession) => persistRefreshedLensSession(profile, refreshedSession)
                : undefined;

            // bind manager
            const txData = await addLensAccountManager(
                {
                    address: safeEvmAddress(manager),
                    permissions: {
                        canSetMetadataUri: true,
                        canTransferNative: true,
                        canTransferTokens: true,
                        canExecuteTransactions: true,
                    },
                },
                undefined,
                session,
                onSessionRefreshed,
            );
            await handleOperationWithLensChain(
                txData,
                true,
                session ? createLensTransactionWaiter(session, onSessionRefreshed) : undefined,
            );

            // capture event
            captureLensBindManagerEvent(profile);

            onFinished?.(true);
        } catch (error) {
            onFinished?.(false);
            throw error;
        } finally {
            onLoadingChange?.(false);
        }
    }, [profile, manager, session, isOwnerConnected, onFinished, onLoadingChange]);

    return (
        <div>
            <div className="flex w-full items-center gap-2 rounded-lg border border-lightLineSecond p-2">
                <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} />
                <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm font-bold text-main">{profile.displayName}</p>
                    <p className="truncate text-sm text-second">@{getProfileDisplayHandle(profile)}</p>
                </div>
            </div>
            <p className="mt-2 py-1 text-center text-medium font-medium text-second">
                {isOwnerConnected ? (
                    <Trans>
                        Assign your Firefly Wallet as your Lens account manager to authorize Firefly for auto login.
                    </Trans>
                ) : (
                    <Trans>
                        Connect the wallet
                        {profile.ownedBy?.address ? `(${formatAddressEthereum(profile.ownedBy?.address, 4)})` : ''} that
                        owns this account and sign to enable auto login.
                    </Trans>
                )}
            </p>
            <ClickableButton
                loading={loading}
                onClick={bindManager}
                className="mt-2 h-10 w-full rounded-lg bg-main text-medium font-bold leading-10 text-primaryBottom"
            >
                {isOwnerConnected ? <Trans>Sign to Authorize</Trans> : <Trans>Connect Wallet</Trans>}
            </ClickableButton>
        </div>
    );
});
