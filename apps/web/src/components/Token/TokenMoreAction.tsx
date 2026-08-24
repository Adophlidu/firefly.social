'use client';

import EyeCloseIcon from '@dimensiondev/assets/eye-close.svg';
import EyeSlashIcon from '@dimensiondev/assets/eye-slash.svg';
import MoreIcon from '@dimensiondev/assets/more.svg';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { PostWithLinkButton } from '#/components/Actions/PostWithLinkButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { TokenBookmarkMenuItem } from '#/components/Token/TokenBookmarkMenuItem.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useToggleHideToken } from '#/hooks/useToggleHideToken.js';
import { captureShareIconClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface TokenMoreActionProps {
    token: CoinGeckoToken;
    chainId?: number;
    address?: string;
    /** The original (long) share link — "Post with link" composes with this. */
    link: string;
    /** Resolves the short link — called (and awaited) only by "Copy link". */
    register: () => Promise<string>;
}

/**
 * The token header's "…" menu: Bookmark / Copy link / Post with link / Hide token.
 * Bookmark mirrors the old header button's login gating (any login); Hide needs
 * a Firefly account because that's where the hidden list lives.
 */
export const TokenMoreAction = memo<TokenMoreActionProps>(function TokenMoreAction({
    token,
    chainId,
    address,
    link,
    register,
}) {
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const { isHidden, isPending, canHide, toggleHide } = useToggleHideToken(token, chainId, address);

    return (
        <MoreActionMenu
            className="z-10"
            loginRequired={false}
            button={
                <Tooltip content={<Trans>More</Trans>} placement="top">
                    <MoreIcon width={20} height={20} className="text-secondary" />
                </Tooltip>
            }
        >
            {({ close }) => (
                <MenuGroup>
                    {isLogin ? (
                        <MenuItem>
                            <TokenBookmarkMenuItem token={{ coinId: token.id, chainId, address }} onClick={close} />
                        </MenuItem>
                    ) : null}
                    <MenuItem>
                        <CopyLinkButton
                            getLink={register}
                            onClick={() => {
                                captureShareIconClickEvent('Token');
                                close();
                            }}
                        />
                    </MenuItem>
                    <MenuItem>
                        <PostWithLinkButton
                            link={link}
                            onClick={() => {
                                captureShareIconClickEvent('Token');
                                close();
                            }}
                        />
                    </MenuItem>
                    {isLoginFirefly && canHide ? (
                        <MenuItem>
                            <MenuButton
                                onClick={() => {
                                    toggleHide();
                                    close();
                                }}
                            >
                                {isPending ? (
                                    <LoadingIcon size={18} />
                                ) : isHidden ? (
                                    <EyeCloseIcon width={18} height={18} />
                                ) : (
                                    <EyeSlashIcon width={18} height={18} />
                                )}
                                <span className="font-bold leading-[22px] text-main">
                                    {isHidden ? <Trans>Unhide token</Trans> : <Trans>Hide token</Trans>}
                                </span>
                            </MenuButton>
                        </MenuItem>
                    ) : null}
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});
