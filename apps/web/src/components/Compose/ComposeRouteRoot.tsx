'use client';

import { DraftPostType } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Trans, useLingui } from '@lingui/react/macro';
import { Outlet, useRouter, useRouterState } from '@tanstack/react-router';
import { isEqual } from 'lodash-es';
import { useEffect } from 'react';

import { ComposeSend } from '#/components/Compose/ComposeSend.js';
import { isEmptyPost } from '#/helpers/isEmptyPost.js';
import { useSaveDraftInCompose } from '#/hooks/useSaveDraftInCompose.js';
import { useComposeModalContext } from '#/modals/ComposeModal/context.js';
import { captureDraftClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useComposeDraftState } from '#/store/useComposeDraftStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export function ComposeRouteRoot() {
    const { t } = useLingui();
    const isMedium = useIsMedium();
    const draftIconSize = isMedium ? 24 : 18;
    const { history, state } = useRouter();
    const { location } = useRouterState();
    const { onClose } = useComposeModalContext();
    const { removeTempDrafts } = useComposeDraftState();
    const [, saveDraftInCompose] = useSaveDraftInCompose(DraftPostType.LocalTemp);
    // Orb comments (lockThread) are ephemeral — hide the drafts button (FW-7894).
    // Plain selector (not `.use.lockThread`): `lockThread` is absent from the
    // store's initial state, so createSelectors never registers it under `.use`.
    const lockThread = useComposeStateStore((state) => state.lockThread);

    const pathname = location.pathname;

    const isDraft = pathname === '/draft';
    const enableBack = isDraft;

    const draftButton = (
        <IconButton
            tooltip={<Trans>Draft</Trans>}
            aria-label={t`Draft`}
            className="cursor-pointer text-fourMain"
            onClick={() => {
                history.push('/draft');
                captureDraftClickEvent();
            }}
        >
            <DocumentIcon className="text-main" width={draftIconSize} height={draftIconSize} />
        </IconButton>
    );

    useEffect(
        () =>
            useComposeStateStore.subscribe((state, prevState) => {
                if (isEqual(state.posts, prevState.posts)) return;

                if (state.posts.some((x) => !isEmptyPost(x))) {
                    saveDraftInCompose();
                } else {
                    removeTempDrafts();
                }
            }),
        [saveDraftInCompose, removeTempDrafts],
    );

    return (
        <>
            <div className="relative flex shrink-0 items-center justify-between pt-safe">
                <ModalTitle
                    title={
                        <div className="flex w-full items-center justify-center gap-1">
                            {[...state.matches].reverse().find((x) => x.context.title)?.context.title ?? (
                                <Trans>Compose</Trans>
                            )}
                            {!isMedium && !isDraft && !lockThread ? draftButton : null}
                        </div>
                    }
                    actions={enableBack ? null : isMedium ? lockThread ? null : draftButton : <ComposeSend />}
                    enableClose={!enableBack}
                    enableBack={enableBack}
                    onBack={() => history.replace('/')}
                    onClose={onClose}
                />
            </div>
            <Outlet />
        </>
    );
}
