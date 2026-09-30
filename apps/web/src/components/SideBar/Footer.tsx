'use client';

import DoubleUser from '@dimensiondev/assets/double-user.svg';
import { SignupStep } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { delay } from '@dimensiondev/utils/delay';
import { Trans } from '@lingui/react/macro';

import { AccountConnectButton } from '#/components/AccountConnectButton.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { restoreFarcasterAccountsIfNeeded } from '#/services/restoreFarcasterAccounts.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';

export function Footer({ collapsed = false }: { collapsed?: boolean }) {
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const isLoading = useAsyncStatusAll();
    const farcasterAccounts = useFarcasterProfileStore.use.accounts();
    const { updateSidebarOpen } = useNavigatorState();

    // The footer's left inset slides from the row inset (its button under the labels) to 14px
    // (its 40px button on the icon axis) while the sidebar animates between its modes; the
    // buttons themselves shrink around their icon (SidebarMode.css).
    return (
        <footer
            data-sidebar-mode={collapsed ? 'compact' : 'expanded'}
            className={classNames(
                'absolute inset-x-0 bottom-20 transition-[padding-left] duration-300 ease-in-out pb-safe-or-10 motion-reduce:transition-none',
                collapsed ? 'pl-2 md:pl-[14px]' : 'pl-2 md:pl-6',
            )}
        >
            <span aria-hidden className="sidebar-compact-only mb-3 ml-1 block w-8 border-t border-line" />
            {isLoginFirefly || isLogin ? (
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
                            className={classNames(
                                'flex h-10 items-center justify-center whitespace-nowrap border text-lg leading-6 transition-[min-width,padding,border-radius,border-color,background-color,color,box-shadow] duration-300 ease-in-out motion-reduce:transition-none',
                                collapsed
                                    ? 'min-w-10 rounded-xl border-line bg-lightBg px-[9px] text-main shadow-sm hover:bg-bg focus-visible:bg-bg'
                                    : 'min-w-[120px] rounded-lg border-transparent bg-lightMain px-4 text-primaryBottom',
                            )}
                            onClick={async () => {
                                updateSidebarOpen(false);
                                await delay(300);
                                location.href = RouteResolver.signup(SignupStep.LoginSocialPlatform);
                            }}
                            aria-label="Sign In"
                        >
                            {isLoading ? <LoadingIcon size={20} /> : <DoubleUser className="size-5 shrink-0" />}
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
