'use client';

import { useRouter as useNextRouter } from '@bprogress/next';
import { PageRoute, PasswordWorkflow, SessionType, Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CloudIcon } from '@dimensiondev/icons/CloudIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { LogOutIcon } from '@dimensiondev/icons/LogOutIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ScanIcon } from '@dimensiondev/icons/ScanIcon';
import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openEditFireflyProfileModal } from '#/controllers/openEditFireflyProfileModal.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import { openLogoutModal } from '#/controllers/openLogoutModal.js';
import { openAndWaitForClosePasswordModal } from '#/controllers/openPasswordModal.js';
import { openSignInToFireflyAppModal } from '#/controllers/openSignInToFireflyAppModal.js';
import { enqueueMessageFromError, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { getAccountsFromStorage } from '#/helpers/getAccountsFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { useFireflyAccountAvatar } from '#/hooks/useFireflyAccountAvatar.js';
import { getMetricsStatus } from '#/providers/firefly/metrics/getMetricsStatus.js';
import { captureEditProfileClickEvent } from '#/providers/telemetry/captureProfileActionEvent.js';
import { captureMultiDeviceLoginClickEvent } from '#/providers/telemetry/captureSyncTokenEvent.js';
import type { AllConnections } from '#/providers/types/Firefly.js';
import { mergeMetrics } from '#/services/metrics.js';
import { verifyAndGetPassword } from '#/services/verifyAndGetPassword.js';

interface FireflyAccountProps {
    profile?: FireflyAccountProfile;
    connections?: AllConnections;
    onChangeMenuOpenStatus?: (open: boolean) => void;
}

function hasOnlyTwitterAccounts(): boolean {
    const fireflySession = getSessionFromStorage(SessionType.Firefly);
    const farcasterAccounts = getAccountsFromStorage(Source.Farcaster);
    const lensAccounts = getAccountsFromStorage(Source.Lens);
    const twitterAccounts = getAccountsFromStorage(Source.Twitter);
    const bskyAccounts = getAccountsFromStorage(Source.Bsky);

    const hasTwitter = twitterAccounts.length > 0;
    const hasOtherAccounts =
        !!fireflySession?.token || farcasterAccounts.length > 0 || lensAccounts.length > 0 || bskyAccounts.length > 0;

    return hasTwitter && !hasOtherAccounts;
}

export const FireflyAccount = memo<FireflyAccountProps>(function FireflyAccount({
    profile,
    connections,
    onChangeMenuOpenStatus,
}) {
    const router = useNextRouter();
    const avatar = useFireflyAccountAvatar();

    const [{ loading: queryMetricsStatusLoading }, queryMetricsStatus] = useAsyncFn(async () => {
        try {
            const status = await getMetricsStatus();
            if (status.hasSetPasscode) {
                const password = await verifyAndGetPassword({
                    skipCheck: true,
                    autoUploadMetrics: false,
                });
                if (password) {
                    await mergeMetrics(password);
                }
            } else {
                await openAndWaitForClosePasswordModal({
                    workflow: PasswordWorkflow.Set,
                });
            }
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Something went wrong.</Trans>);
            throw error;
        }
    }, []);

    if (!profile) return null;

    return (
        <div className="flex h-[76px] items-center gap-2 rounded-lg border border-highlight px-2">
            <Avatar src={avatar} size={60} alt={profile.uid ?? ''} />
            <div className="mr-auto flex h-[60px] flex-col items-start justify-center text-sm">
                {!profile.avatar || !profile.displayName ? (
                    <ClickableButton
                        className="h-5 cursor-pointer text-sm font-bold leading-5 text-highlight hover:underline"
                        onClick={() => {
                            openEditFireflyProfileModal({
                                profile,
                                connections,
                            });
                        }}
                        aria-label="Edit Profile"
                    >
                        <Trans>Edit Profile</Trans>
                    </ClickableButton>
                ) : (
                    <span className="h-5 font-bold leading-5">{profile?.displayName || 'Firefly Account'}</span>
                )}
                <span className="h-5 leading-5 text-secondary">UID: {profile?.uid}</span>
            </div>
            <MoreActionMenu
                className="z-10"
                loginRequired={false}
                onMenuOpenChange={onChangeMenuOpenStatus}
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
            >
                <MenuGroup>
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className="w-full"
                                onClick={() => {
                                    openEditFireflyProfileModal({
                                        profile,
                                        connections,
                                    });
                                    close();
                                    captureEditProfileClickEvent();
                                }}
                            >
                                <EditSquareIcon width={18} height={18} />
                                <span className="font-bold leading-[22px] text-main">
                                    <Trans>Edit profile</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className="w-full"
                                onClick={() => {
                                    close();
                                    if (hasOnlyTwitterAccounts()) {
                                        enqueueWarningMessage(
                                            <Trans>X desktop login is currently unavailable on mobile.</Trans>,
                                        );
                                        return;
                                    }
                                    openSignInToFireflyAppModal();
                                }}
                            >
                                <ScanIcon width={18} height={18} />
                                <span className="font-bold leading-[22px] text-main">
                                    <Trans>Sign in on mobile</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className="w-full"
                                disabled={queryMetricsStatusLoading}
                                onClick={async () => {
                                    if (queryMetricsStatusLoading) return;
                                    captureMultiDeviceLoginClickEvent();
                                    await queryMetricsStatus();
                                    close();
                                }}
                            >
                                {queryMetricsStatusLoading ? (
                                    <LoadingIcon size="md" className="shrink-0" />
                                ) : (
                                    <CloudIcon width={18} height={18} />
                                )}
                                <span className="font-bold leading-[22px] text-main">
                                    <Trans>Multi-device login</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className="w-full"
                                onClick={() => {
                                    close();
                                    closeLoginModal();
                                    openLogoutModal();

                                    router.prefetch(PageRoute.Signup);
                                }}
                            >
                                <LogOutIcon width={18} height={18} className="text-danger" />
                                <span className="font-bold leading-[22px] text-danger">
                                    <Trans>Log out</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                </MenuGroup>
            </MoreActionMenu>
        </div>
    );
});
