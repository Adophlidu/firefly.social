'use client';

import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { LogOutIcon } from '@dimensiondev/icons/LogOutIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openEditFireflyProfileModal } from '#/controllers/openEditFireflyProfileModal.js';
import { openLogoutModal } from '#/controllers/openLogoutModal.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useDeleteFireflyAccount } from '#/hooks/useDeleteFireflyAccount.js';
import { useFireflyAccountAvatar } from '#/hooks/useFireflyAccountAvatar.js';
import { captureEditProfileClickEvent } from '#/providers/telemetry/captureProfileActionEvent.js';

export function FireflyAccountCard() {
    const { data, isLoading, error } = useAllConnections();

    const account = data?.fireflyAccount;
    const avatar = useFireflyAccountAvatar();
    const [, deleteFireflyAccount] = useDeleteFireflyAccount();

    if (!isLoading && (error || !account)) return null;

    return (
        <>
            <div
                className={cn(
                    'flex w-full items-center rounded-lg border p-2',
                    isLoading ? 'border-transparent' : 'border-highlight',
                )}
            >
                <div
                    className={cn(
                        'mr-2 size-[60px] shrink-0 rounded-full',
                        isLoading ? 'animate-pulse bg-skeleton motion-reduce:animate-none' : 'bg-bg',
                    )}
                >
                    {!isLoading ? <Avatar size={60} alt="firefly-avatar" className="!z-0" src={avatar ?? ''} /> : null}
                </div>
                <div className="mr-2 flex h-10 flex-col items-start justify-evenly text-sm font-normal leading-5">
                    <div
                        className={cn('min-w-12', isLoading ? 'h-3' : 'h-5', {
                            'animate-pulse rounded bg-skeleton motion-reduce:animate-none': isLoading,
                        })}
                    >
                        {!isLoading
                            ? account?.displayName || (
                                  <ClickableButton
                                      className="font-semibold text-highlight hover:underline"
                                      onClick={() => {
                                          openEditFireflyProfileModal({
                                              profile: account,
                                              connections: data?.__origin__,
                                          });
                                          captureEditProfileClickEvent();
                                      }}
                                  >
                                      <Trans>Edit profile</Trans>
                                  </ClickableButton>
                              )
                            : null}
                    </div>
                    <div
                        className={cn('min-w-[120px] text-second', isLoading ? 'h-3' : 'h-5', {
                            'animate-pulse rounded bg-skeleton motion-reduce:animate-none': isLoading,
                        })}
                    >
                        {!isLoading ? <Trans>UID: {account?.uid}</Trans> : null}
                    </div>
                </div>
                <div className="ml-auto flex items-center space-x-2">
                    {isLoading ? (
                        <>
                            <Skeleton className="size-9 rounded-lg" />
                        </>
                    ) : (
                        <>
                            <MoreActionMenu
                                className="z-10"
                                menuButton={
                                    <Tooltip content={<Trans>More</Trans>} placement="top">
                                        <HeadlessMenuButton
                                            aria-label={t`More`}
                                            className="flex size-9 items-center justify-center rounded-lg outline-none hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-highlight"
                                        >
                                            <MoreIcon width={20} height={20} className="size-5 shrink-0" />
                                        </HeadlessMenuButton>
                                    </Tooltip>
                                }
                            >
                                <MenuGroup className="min-w-[220px]">
                                    <MenuItem>
                                        {({ close }) => (
                                            <MenuButton
                                                className="w-full"
                                                onClick={() => {
                                                    openEditFireflyProfileModal({
                                                        profile: account,
                                                        connections: data?.__origin__,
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
                                    {/* Destructive actions live in the menu with a label, not as a bare red icon
                                        next to it (#11829 M26). openLogoutModal asks for confirmation. */}
                                    <MenuItem>
                                        {({ close }) => (
                                            <MenuButton
                                                className="w-full"
                                                onClick={() => {
                                                    close();
                                                    openLogoutModal();
                                                }}
                                            >
                                                <LogOutIcon width={18} height={18} className="text-danger" />
                                                <span className="font-bold leading-[22px] text-danger">
                                                    <Trans>Log out</Trans>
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
                                                    deleteFireflyAccount();
                                                }}
                                            >
                                                <DeleteIcon width={18} height={18} className="text-danger" />
                                                <span className="font-bold leading-[22px] text-danger">
                                                    <Trans>Delete Firefly account</Trans>
                                                </span>
                                            </MenuButton>
                                        )}
                                    </MenuItem>
                                </MenuGroup>
                            </MoreActionMenu>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
