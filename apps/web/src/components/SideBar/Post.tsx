'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useEffect } from 'react';

import { activateComposeModalOnIdle } from '#/controllers/activateComposeModal.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { useCurrentVisitingChannel } from '#/hooks/useCurrentVisitingChannel.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

interface PostProps {
    collapsed?: boolean;
}

export function Post({ collapsed = false }: PostProps) {
    const isLogin = useIsLogin();
    const currentChannel = useCurrentVisitingChannel();
    const state = useSignedInSlotState(isLogin);

    // A signed-in visitor is likely to post: mount the deferred composer while
    // the browser is idle so the click below opens it without a chunk download.
    useEffect(() => {
        if (state !== 'signed-in') return;
        return activateComposeModalOnIdle();
    }, [state]);

    if (state === 'signed-out') return null;

    // While the session is unknown the button still occupies its row so the menu keeps its height.
    // `data-session-only` lets globals.css drop that row for visitors whose session hint cookie
    // says there is no session to wait for. Clicks are ignored until then (a `disabled` attribute
    // would dim the button through `disabled:opacity-50` and flash once the session resolves), so
    // a click on the reserved row cannot open the composer.
    const reserved = state === 'pending';
    const onClick = () => {
        if (reserved) return;
        openComposeModal({
            type: 'compose',
            channel: currentChannel,
        });
    };

    // One button in both sidebar modes: the full-width pill shrinks into the 40px circle on the
    // icon axis (6px in from the row) while its label and plus cross-fade (SidebarMode.css).
    return (
        <li
            className="mt-6 px-2"
            data-session-only={reserved ? '' : undefined}
            data-sidebar-mode={collapsed ? 'compact' : 'expanded'}
        >
            <Tooltip content={<Trans>Post</Trans>} placement="right" disabled={!collapsed}>
                <ClickableButton
                    className={cn(
                        'flex h-10 items-center justify-center bg-main p-0 text-xl font-bold leading-6 text-primaryBottom transition-[width,margin-left,border-radius] duration-300 ease-in-out motion-reduce:transition-none max-md:hidden',
                        collapsed ? 'ml-1.5 w-10 rounded-full' : 'w-full rounded-2xl',
                    )}
                    aria-disabled={reserved}
                    // Christmas skin hook (a snow cap on the button, FestiveChrome.css); unstyled otherwise.
                    data-festive="post"
                    aria-label={collapsed ? t`Post` : undefined}
                    onClick={onClick}
                >
                    <span className="sidebar-expanded-only">
                        <Trans>Post</Trans>
                    </span>
                    <AddIcon className="sidebar-compact-only size-5" aria-hidden="true" />
                </ClickableButton>
            </Tooltip>
        </li>
    );
}
