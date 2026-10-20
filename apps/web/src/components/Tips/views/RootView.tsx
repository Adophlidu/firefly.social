'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Popover } from '@dimensiondev/ui/Popover';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { Outlet, useRouter, useRouterState } from '@tanstack/react-router';
import { createContext, useContext } from 'react';

import { TipsRoutePath } from '#/components/Tips/TipsModalRouter.js';
import { closeTipsModal } from '#/controllers/openTipsModal.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';

export const OpenTipsModalContext = createContext<boolean>(false);
export const CloseTipsOnSuccessContext = createContext(false);
export const TipsSuccessContext = createContext<((result: TipsSuccessResult) => Promise<void> | void) | undefined>(
    undefined,
);

export function RootView() {
    const isMedium = useIsMedium();
    const router = useRouter();
    const open = useContext(OpenTipsModalContext);

    const { location, matches } = useRouterState();
    const pathname = location.pathname;
    const contextTitle = [...matches].reverse().find((x) => x.context.title)?.context.title;
    const title = contextTitle ?? <Trans>Tips</Trans>;

    const onBack = () => {
        router.history.back();
    };

    const onClose = () => {
        closeTipsModal();
    };

    const isListView = pathname === TipsRoutePath.SELECT_RECIPIENT || pathname === TipsRoutePath.SELECT_TOKEN;
    const content = (
        <div className={cn('flex w-full flex-col', { 'h-[382px] md:h-[512px]': isListView })}>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                <Outlet />
            </div>
        </div>
    );

    if (isMedium) {
        return (
            <Modal
                title={title}
                size="md"
                enableClose={!isListView}
                enableBack={isListView}
                open={open}
                onBack={onBack}
                onClose={onClose}
                disableDialogClose={false}
            >
                <div className="z-10 bg-lightBottom text-medium text-lightMain dark:bg-darkBottom">{content}</div>
            </Modal>
        );
    }

    return (
        <Popover open={open} onClose={onClose} dialogPanelClassName="!pt-5">
            <ModalTitle
                title={title}
                enableClose={!isListView}
                enableBack={isListView}
                onBack={onBack}
                onClose={onClose}
                className="px-1 pb-4 pt-2"
            />
            <div className="px-3 pb-3 text-medium text-lightMain">{content}</div>
        </Popover>
    );
}
