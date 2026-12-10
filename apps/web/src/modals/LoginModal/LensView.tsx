'use client';

import OrbIcon from '@dimensiondev/assets/orb.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { AsyncStatus, NetworkType, Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ScanIcon } from '@dimensiondev/icons/ScanIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { AbortError, ForbiddenError } from '@dimensiondev/utils/error';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { useAppKitAccount } from '@reown/appkit/react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useRouter } from '@tanstack/react-router';
import { compact, first, uniqBy } from 'lodash-es';
import { memo, useState } from 'react';
import { useConnection } from 'wagmi';

import { SignupEntry } from '#/components/Profile/SignupEntry.js';
import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { PRIVY_CONNECTOR_ID } from '#/constants/privy.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { enqueueForbiddenMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { isInternalLensHandle } from '#/helpers/isInternalLensHandle.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCanBindMoreAccount } from '#/hooks/useCanBindMoreAccount.js';
import { logger } from '#/libs/Logger.js';
import { createAccountForProfileId } from '#/providers/lens/createAccountForProfileId.js';
import { getProfilesByAddress } from '#/providers/lens/getProfilesByAddress.js';
import { fetchLensLastLoggedInAccount } from '#/providers/lens/lensAccountReadApi.js';
import { reLoginLensCurrentAccountWithPrivy } from '#/providers/lens/reLoginLensCurrentAccountWithPrivy.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { addAccount } from '#/services/account.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

export const LensView = memo(function LensView() {
    const controller = useAbortController();
    const { setAsyncStatus } = useGlobalState();
    const [frozenProfiles, setFrozenProfiles] = useState<Profile[]>();

    const router = useRouter();
    const { history } = router;

    const account = useConnection();
    const { address: appkitEvmAddress } = useAppKitAccount({ namespace: 'eip155' });
    const address = account.address ?? appkitEvmAddress;
    const isConnected = account.isConnected || !!appkitEvmAddress;
    const { data: canBindMoreAccount } = useCanBindMoreAccount(Source.Lens);
    const { expectedProfile } = useLocation().search as { expectedProfile?: string };

    const currentLensAccounts = useLensProfileStore.use.accounts();
    const [selectedProfile, setSelectedProfile] = useState<Profile>();

    const {
        data: managedProfiles = EMPTY_LIST,
        isLoading,
        isRefetching,
    } = useQuery({
        retry: false,
        enabled: !!address,
        staleTime: 0,
        queryKey: ['lens', 'profiles', address?.toLowerCase()],
        queryFn: async () => {
            try {
                if (!address) return EMPTY_LIST;

                const profiles = await getProfilesByAddress(address);
                const lastLoggedIn = await runInSafeAsync(() => fetchLensLastLoggedInAccount(address));
                return uniqBy(
                    compact([
                        lastLoggedIn
                            ? profiles.find((x) => isSameEthereumAddress(x.profileId, lastLoggedIn.address))
                            : null,
                        ...(profiles || EMPTY_LIST),
                    ]),
                    (x) => x.profileId,
                );
            } catch (error) {
                enqueueMessageFromError(error, <Trans>Failed to fetch profiles.</Trans>);
                logger.error('[login lens] Failed to fetch profiles', error);

                throw error;
            }
        },
        select: (profiles) => {
            if (!profiles) return EMPTY_LIST;
            const list = profiles.filter(
                (x) => !currentLensAccounts.some((y) => isSameProfile(x, y.profile)) && !isInternalLensHandle(x.handle),
            );
            if (expectedProfile) return list.sort((x) => (x.profileId === expectedProfile ? -1 : 0));
            return list;
        },
    });

    const profiles = frozenProfiles || managedProfiles;
    const currentProfile = selectedProfile || first(profiles);
    const isFetching = isLoading || isRefetching;
    const isPrivy = !!address && account.connector?.id === PRIVY_CONNECTOR_ID;

    const [{ loading }, login] = useAsyncFn(async () => {
        if (!currentProfile) return;

        controller.current.renew();
        setFrozenProfiles(managedProfiles);

        try {
            setAsyncStatus(Source.Lens, AsyncStatus.Pending);

            const { account } = await createAccountForProfileId(currentProfile, controller.current.signal);
            const done = await addAccount(account, {
                signal: controller.current.signal,
            });
            if (done) {
                closeLoginModal();
                enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Lens)} account is now connected.</Trans>);

                // try re-login with privy if possible
                reLoginLensCurrentAccountWithPrivy(account);
            }
        } catch (error) {
            if (AbortError.is(error)) return;
            if (error instanceof ForbiddenError) {
                enqueueForbiddenMessage();
                return;
            }
            if (error instanceof FireflyAlreadyBoundError) {
                const conflictSession = error.session;
                closeLoginModal();
                openBindConflictModal({
                    source: Source.Lens,
                    accountLabel: `@${getProfileDisplayHandle(currentProfile)}`,
                    lookup: { lensProfileId: currentProfile.profileId },
                    onSwitchAccount: conflictSession
                        ? async () => {
                              const fireflySession = await restoreFireflySession(conflictSession);
                              const account = {
                                  session: conflictSession,
                                  profile: currentProfile,
                                  fireflySession,
                              };
                              const done = await addAccount(account, { forceOverwrite: true });
                              if (done) {
                                  enqueueSuccessMessage(
                                      <Trans>Your {resolveSourceName(Source.Lens)} account is now connected.</Trans>,
                                  );
                                  reLoginLensCurrentAccountWithPrivy(account);
                              }
                          }
                        : undefined,
                });
                return;
            }
            enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
            throw error;
        } finally {
            setAsyncStatus(Source.Lens, AsyncStatus.Idle);
            setFrozenProfiles(undefined);
        }
    }, [currentProfile, controller, managedProfiles, setAsyncStatus]);

    return (
        <div className="flex flex-col p-6 pt-0 md:w-[400px]">
            <button
                type="button"
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-lightHighlight p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight max-md:hidden"
                onClick={() => {
                    history.replace('/orb');
                    TelemetryProvider.captureEvent(EventId.ORB_LOGIN_IN_CLICK, {});
                }}
            >
                <OrbIcon />
                <div className="flex flex-1 flex-col text-left text-[14px] leading-5 text-main">
                    <span>
                        <Trans>Orb Mobile</Trans>
                    </span>
                    <span className="text-second">
                        <Trans>Scan QR code to access your account</Trans>
                    </span>
                </div>
                <ScanIcon className="size-[20px]" />
            </button>
            <div className="my-3 px-2 text-center text-[14px] leading-[14px] max-md:hidden">
                {isConnected ? (
                    <Trans>
                        Or select an account from your
                        <button
                            type="button"
                            className="ml-1 cursor-pointer rounded text-highlight outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                            onClick={() => {
                                openWalletConnectModal({ networkType: NetworkType.Ethereum });
                            }}
                        >
                            current wallet
                        </button>
                    </Trans>
                ) : (
                    <Trans>OR</Trans>
                )}
            </div>

            {address ? (
                profiles.length > 0 ? (
                    <div
                        role="radiogroup"
                        className="no-scrollbar flex max-h-[278px] flex-col gap-2 overflow-auto max-md:max-h-[calc(100vh_-_136px)]"
                    >
                        {profiles.map((profile) => {
                            return (
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={isSameProfile(currentProfile, profile)}
                                    className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-secondaryLine p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                                    key={profile.profileId}
                                    onClick={() => {
                                        setSelectedProfile(profile);
                                    }}
                                >
                                    <ProfileAvatar
                                        className="shrink-0"
                                        profile={profile}
                                        size={40}
                                        enableDefaultAvatar
                                        enableSourceIcon={false}
                                    />

                                    <div className="flex min-w-0 flex-1 flex-col text-left text-[14px] leading-5">
                                        <span className="max-w-full truncate font-bold text-main">
                                            {profile.displayName}
                                        </span>
                                        <span className="max-w-full truncate text-second">
                                            @{getProfileDisplayHandle(profile)}
                                        </span>
                                    </div>
                                    <CircleCheckboxIcon
                                        className="shrink-0"
                                        checked={isSameProfile(currentProfile, profile)}
                                    />
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex h-[228px] flex-col items-center justify-center gap-1 text-[14px] leading-6 text-second max-md:max-h-[calc(100vh_-_136px)]">
                        {isFetching ? (
                            <LoadingIcon />
                        ) : (
                            <p>
                                <span>
                                    <Trans>No Lens profile found,</Trans>
                                </span>
                                <br />
                                {canBindMoreAccount &&
                                envs.external.NEXT_PUBLIC_LENS_SIGNUP === STATUS.Enabled &&
                                !isPrivy ? (
                                    <Trans>
                                        <ClickableButton
                                            className="mx-1 text-highlight"
                                            onClick={() => {
                                                openWalletConnectModal({ networkType: NetworkType.Ethereum });
                                            }}
                                        >
                                            change
                                        </ClickableButton>{' '}
                                        wallet or{' '}
                                        <SignupEntry
                                            className="text-highlight"
                                            source={Source.Lens}
                                            onClick={() => {
                                                closeLoginModal();
                                            }}
                                        >
                                            sign up
                                        </SignupEntry>{' '}
                                        on Firefly
                                    </Trans>
                                ) : (
                                    <span>
                                        <Trans>
                                            please{' '}
                                            <ClickableButton
                                                className="mx-1 text-highlight"
                                                onClick={() => {
                                                    openWalletConnectModal({ networkType: NetworkType.Ethereum });
                                                }}
                                            >
                                                change
                                            </ClickableButton>{' '}
                                            to another wallet.
                                        </Trans>
                                    </span>
                                )}
                            </p>
                        )}
                    </div>
                )
            ) : null}

            {address ? (
                <ActionButton
                    disabled={!currentProfile || !profiles.length || isFetching}
                    loading={loading}
                    onClick={() => login()}
                    className="mt-2 flex-none"
                >
                    {loading ? <Trans>Signing to confirm</Trans> : <Trans>Sign to Confirm</Trans>}
                </ActionButton>
            ) : (
                <ActionButton
                    className="mt-2 flex-none"
                    onClick={() => {
                        openWalletConnectModal({ networkType: NetworkType.Ethereum });
                    }}
                >
                    <Trans>Connect Wallet</Trans>
                </ActionButton>
            )}
        </div>
    );
});
