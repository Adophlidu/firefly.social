'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { Outlet, useRouter, useRouterState } from '@tanstack/react-router';
import { createContext, useContext } from 'react';

import { closeTipsModal } from '#/controllers/openTipsModal.js';
import { tipsStepFromPath } from '#/helpers/tipsFlow.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const OpenTipsModalContext = createContext<boolean>(false);
export const CloseTipsOnSuccessContext = createContext(false);
export const TipsSuccessContext = createContext<((result: TipsSuccessResult) => Promise<void> | void) | undefined>(
    undefined,
);

export function RootView() {
    const isMedium = useIsMedium();
    const router = useRouter();
    const open = useContext(OpenTipsModalContext);
    const { showLoadingView, showFailedView, isSending } = useTipsStore();

    const { location, matches } = useRouterState();
    const pathname = location.pathname;
    const contextTitle = [...matches].reverse().find((x) => x.context.title)?.context.title;
    const title = contextTitle ?? <Trans>Tips</Trans>;
    const step = tipsStepFromPath(pathname);
    const showBack = !!step && !showLoadingView && !showFailedView && !isSending && router.history.canGoBack();

    const onBack = () => {
        router.history.back();
    };

    const onClose = () => {
        closeTipsModal();
    };

    const isListView = step === 'recipient' || step === 'token';
    // The form and its two pickers share one height, so moving between them does not resize the modal.
    const isFormView = !!step && !showLoadingView && !showFailedView;
    const content = (
        <div className={cn('flex w-full flex-col', { 'h-[400px]': isFormView })}>
            <div
                className={cn(
                    'no-scrollbar flex min-h-0 flex-1 flex-col',
                    isListView ? 'overflow-hidden' : 'overflow-y-auto',
                )}
            >
                <Outlet />
            </div>
        </div>
    );

    if (isMedium) {
        return (
            <Modal
                title={title}
                size="md"
                enableClose={!showBack}
                enableBack={showBack}
                open={open}
                onBack={onBack}
                onClose={onClose}
                disableDialogClose={false}
            >
                <div className="z-10 bg-bgModal text-medium text-lightMain">{content}</div>
            </Modal>
        );
    }

    return (
        <BottomSheet open={open} onClose={onClose} dialogPanelClassName="!pt-5">
            {/* Sheet already has a drag handle + backdrop dismiss; only show back on nested steps. */}
            <ModalTitle
                title={title}
                enableClose={false}
                enableBack={showBack}
                onBack={onBack}
                onClose={onClose}
                className="px-1 pb-4 pt-2"
            />
            <div className="px-3 pb-3 text-medium text-lightMain">{content}</div>
        </BottomSheet>
    );
}
