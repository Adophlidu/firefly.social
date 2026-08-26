'use client';

import type { SocialSource } from '@dimensiondev/enums';
import {
    MoreActionMenu as GenericMoreActionMenu,
    type MoreActionMenuProps as GenericMoreActionMenuProps,
    type MoreActionMenuRenderContext,
} from '@dimensiondev/ui/MoreActionMenu';
import type { MouseEvent } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useFireflyIdentityState } from '#/store/useFireflyIdentityStore.js';

export type { MoreActionMenuRenderContext };

export interface MoreActionMenuProps extends Omit<GenericMoreActionMenuProps, 'hidden' | 'onTriggerClick'> {
    source?: SocialSource;
    loginRequired?: boolean;
}

export function MoreActionMenu({ source, loginRequired = true, ...rest }: MoreActionMenuProps) {
    const isLogin = useIsLogin();
    const { walletProfile } = useFireflyIdentityState();

    const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (!isLogin && loginRequired) {
            event.preventDefault();
            openLoginModalWithGuard({ source });
        }
    };

    return (
        <GenericMoreActionMenu
            {...rest}
            hidden={!!walletProfile?.hacked}
            onTriggerClick={loginRequired ? handleTriggerClick : undefined}
        />
    );
}
