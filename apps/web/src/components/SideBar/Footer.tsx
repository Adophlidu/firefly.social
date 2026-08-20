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
import { WalletConnectButton } from '#/components/WalletConnectButton.js';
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

    return (
        <footer
            className={classNames('absolute inset-x-0 bottom-20 pb-safe-or-10', {
                'flex flex-col items-center': collapsed,
                'pl-2 md:pl-6': !collapsed,
            })}
        >
            {collapsed ? <span aria-hidden className="mb-3 block w-8 border-t border-line" /> : null}
            {isLoginFirefly || isLogin ? (
                <div className="flex flex-col items-start gap-6">
                    <WalletConnectButton iconOnly={collapsed} />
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
            ) : collapsed ? (
                <div className="mb-4 flex justify-center">
                    <Tooltip content={<Trans>Sign In</Trans>} placement="right">
                        <ClickableButton
                            disabled={isLoading}
                            className="flex size-10 items-center justify-center rounded-xl border border-line bg-lightBg text-main shadow-sm hover:bg-bg focus-visible:bg-bg"
                            onClick={async () => {
                                updateSidebarOpen(false);
                                await delay(300);
                                location.href = RouteResolver.signup(SignupStep.LoginSocialPlatform);
                            }}
                            aria-label="Sign In"
                        >
                            {isLoading ? <LoadingIcon size={20} /> : <DoubleUser className="size-5" />}
                        </ClickableButton>
                    </Tooltip>
                </div>
            ) : (
                <div className="mb-4 flex justify-start">
                    <ClickableButton
                        disabled={isLoading}
                        className="mr-2 flex min-w-[120px] items-center justify-center rounded-lg bg-lightMain px-4 py-2 text-lg leading-6 text-primaryBottom"
                        onClick={async () => {
                            updateSidebarOpen(false);
                            await delay(300);
                            location.href = RouteResolver.signup(SignupStep.LoginSocialPlatform);
                        }}
                        aria-label="Sign In"
                    >
                        {isLoading ? (
                            <LoadingIcon />
                        ) : (
                            <>
                                <DoubleUser className="size-5" />
                                <Trans>Sign In</Trans>
                            </>
                        )}
                    </ClickableButton>
                </div>
            )}
        </footer>
    );
}
