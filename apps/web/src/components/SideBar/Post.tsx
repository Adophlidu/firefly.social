'use client';

import { useMounted } from '@dimensiondev/hooks/useMounted';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { PlusIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';

import { openComposeModal } from '#/controllers/openComposeModal.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentVisitingChannel } from '#/hooks/useCurrentVisitingChannel.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

interface PostProps {
    collapsed?: boolean;
}

export function Post({ collapsed = false }: PostProps) {
    const mounted = useMounted();
    const isLogin = useIsLogin();
    const isSyncing = useAsyncStatusAll();
    const currentChannel = useCurrentVisitingChannel();

    if (!mounted) return null;

    return isLogin && !isSyncing ? (
        collapsed ? (
            <li className="mt-6 flex justify-center">
                <Tooltip content={<Trans>Post</Trans>} placement="right">
                    <ClickableButton
                        className="flex size-10 items-center justify-center rounded-full bg-main p-0 text-primaryBottom"
                        onClick={() =>
                            openComposeModal({
                                type: 'compose',
                                channel: currentChannel,
                            })
                        }
                    >
                        <PlusIcon className="size-5" aria-hidden="true" />
                    </ClickableButton>
                </Tooltip>
            </li>
        ) : (
            <li className="px-2">
                <ClickableButton
                    className="mt-6 hidden w-full rounded-2xl bg-main p-2 text-xl font-bold leading-6 text-primaryBottom md:block"
                    onClick={() => {
                        openComposeModal({
                            type: 'compose',
                            channel: currentChannel,
                        });
                    }}
                >
                    <Trans>Post</Trans>
                </ClickableButton>
            </li>
        )
    ) : null;
}
