'use client';

import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { UsersIcon } from '@dimensiondev/icons/UsersIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { delay } from '@dimensiondev/utils/delay';
import { Trans, useLingui } from '@lingui/react/macro';

import { AccountConnectButton } from '#/components/AccountConnectButton.js';
import { OpenFireflyAppButton } from '#/components/OpenFireflyAppButton.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { restoreFarcasterAccountsIfNeeded } from '#/services/restoreFarcasterAccounts.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';

export function Footer({ collapsed = false, sticky = false }: { collapsed?: boolean; sticky?: boolean }) {
    const { t } = useLingui();
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const isLoading = useAsyncStatusAll();
    const farcasterAccounts = useFarcasterProfileStore.use.accounts();
    const { updateSidebarOpen } = useNavigatorState();

    // The footer's left inset slides from the row inset (its button under the labels) to 14px
    // (its 40px button on the icon axis) while the sidebar animates between its modes; the
    // buttons themselves shrink around their icon (SidebarMode.css). Sticky mode is the mobile
    // drawer's pinned bottom layer — full-width CTAs, no absolute positioning.
    return (
        <footer
            data-sidebar-mode={collapsed ? 'compact' : 'expanded'}
            className={cn(
                'transition-[padding-left] duration-300 ease-in-out motion-reduce:transition-none',
                sticky ? 'pb-safe-or-4' : 'absolute inset-x-0 bottom-0 pb-safe-or-10',
                collapsed ? 'pl-2 md:pl-[14px]' : sticky ? '' : 'pl-2 md:pl-6',
            )}
        >
            <span aria-hidden className="sidebar-compact-only mb-3 ml-1 block w-8 border-t border-line" />
            {sticky ? (
                <div className="flex flex-col gap-4">
                    <OpenFireflyAppButton className="flex min-h-12 w-full items-center gap-x-4 rounded-lg px-2 py-3 text-xl font-bold leading-7 text-fireflyBrand">
                        <ExternalLinkIcon width={24} height={24} />
                        <span>
                            <Trans>Mobile App</Trans>
                        </span>
                    </OpenFireflyAppButton>
                    {isLoginFirefly || isLogin ? (
                        <AccountConnectButton
                            fullWidth
                            onClick={async () => {
                                updateSidebarOpen(false);
                                await delay(300);
                                openLoginModalWithGuard();
                                await restoreFarcasterAccountsIfNeeded(farcasterAccounts);
                            }}
                        />
                    ) : (
                        <ClickableButton
                            disabled={isLoading}
                            className="flex min-h-12 w-full items-center justify-center gap-3 whitespace-nowrap rounded-full border border-transparent bg-lightMain px-4 text-xl font-bold leading-7 text-primaryBottom"
                            onClick={async () => {
                                updateSidebarOpen(false);
                                await delay(300);
                                openLoginModalWithGuard();
                            }}
                            aria-label={t`Sign In`}
                        >
                            {isLoading ? <LoadingIcon size="md" /> : <UsersIcon className="size-6 shrink-0" />}
                            <Trans>Sign In</Trans>
                        </ClickableButton>
                    )}
                </div>
            ) : isLoginFirefly || isLogin ? (
                <div className="flex flex-col items-start gap-6">
                    <AccountConnectButton
                        iconOnly={collapsed}
                        onClick={async () => {
                            updateSidebarOpen(false);
                            await delay(300);
                            openLoginModalWithGuard();
                            await restoreFarcasterAccountsIfNeeded(farcasterAccounts);
                        }}
                    />
                </div>
            ) : (
                <div className="mb-4 flex justify-start">
                    <Tooltip content={<Trans>Sign In</Trans>} placement="right" disabled={!collapsed}>
                        <ClickableButton
                            disabled={isLoading}
                            className={cn(
                                'flex h-10 items-center justify-center whitespace-nowrap border text-lg leading-6 transition-[min-width,padding,border-radius,border-color,background-color,color,box-shadow] duration-300 ease-in-out motion-reduce:transition-none',
                                collapsed
                                    ? 'min-w-10 rounded-xl border-line bg-lightBg px-[9px] text-main shadow-sm hover:bg-bg focus-visible:bg-bg'
                                    : 'min-w-[120px] rounded-lg border-transparent bg-lightMain px-4 text-primaryBottom',
                            )}
                            onClick={async () => {
                                updateSidebarOpen(false);
                                await delay(300);
                                openLoginModalWithGuard();
                            }}
                            aria-label={t`Sign In`}
                        >
                            {isLoading ? <LoadingIcon size="md" /> : <UsersIcon className="size-5 shrink-0" />}
                            <span className="sidebar-collapsible">
                                <span className="sidebar-expanded-only">
                                    <Trans>Sign In</Trans>
                                </span>
                            </span>
                        </ClickableButton>
                    </Tooltip>
                </div>
            )}
        </footer>
    );
}
