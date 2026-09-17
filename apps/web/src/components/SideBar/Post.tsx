'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { PlusIcon } from '@heroicons/react/24/outline';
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

    return collapsed ? (
        <li className="mt-6 flex justify-center" data-session-only={reserved ? '' : undefined}>
            <Tooltip content={<Trans>Post</Trans>} placement="right">
                <ClickableButton
                    className="flex size-10 items-center justify-center rounded-full bg-main p-0 text-primaryBottom"
                    aria-disabled={reserved}
                    onClick={onClick}
                >
                    <PlusIcon className="size-5" aria-hidden="true" />
                </ClickableButton>
            </Tooltip>
        </li>
    ) : (
        <li className="px-2" data-session-only={reserved ? '' : undefined}>
            <ClickableButton
                className="mt-6 hidden w-full rounded-2xl bg-main p-2 text-xl font-bold leading-6 text-primaryBottom md:block"
                aria-disabled={reserved}
                onClick={onClick}
            >
                <Trans>Post</Trans>
            </ClickableButton>
        </li>
    );
}
