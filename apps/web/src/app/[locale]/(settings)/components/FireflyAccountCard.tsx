'use client';

import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { LogOutIcon } from '@dimensiondev/icons/LogOutIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { classNames } from '@dimensiondev/utils/classNames';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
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
                className={classNames(
                    'flex w-full items-center rounded-lg border p-2',
                    isLoading ? 'animate-pulse border-transparent' : 'border-highlight',
                )}
            >
                <div className="mr-2 size-[60px] shrink-0 rounded-full bg-bg">
                    {!isLoading ? <Avatar size={60} alt="firefly-avatar" className="!z-0" src={avatar ?? ''} /> : null}
                </div>
                <div className="mr-2 flex h-10 flex-col items-start justify-evenly text-sm font-normal leading-5">
                    <div
                        className={classNames('min-w-12', isLoading ? 'h-3' : 'h-5', {
                            'animate-pulse bg-bg': isLoading,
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
                        className={classNames('min-w-[120px] text-second', isLoading ? 'h-3' : 'h-5', {
                            'animate-pulse bg-bg': isLoading,
                        })}
                    >
                        {!isLoading ? <Trans>UID: {account?.uid}</Trans> : null}
                    </div>
                </div>
                <div className="ml-auto flex items-center space-x-2">
                    {isLoading ? (
                        <>
                            {new Array(2).fill(0).map((_, i) => (
                                <div key={i} className="size-5 rounded-lg bg-bg" />
                            ))}
                        </>
                    ) : (
                        <>
                            <ClickableButton
                                className="flex size-5 items-center justify-center rounded-lg text-danger"
                                onClick={() => openLogoutModal()}
                            >
                                <LogOutIcon className="size-5 shrink-0" />
                            </ClickableButton>
                            <MoreActionMenu
                                className="z-10"
                                menuButton={
                                    <HeadlessMenuButton className="flex size-5 items-center justify-center rounded-lg">
                                        <MoreIcon className="size-5 shrink-0" />
                                    </HeadlessMenuButton>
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
