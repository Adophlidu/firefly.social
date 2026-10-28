'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Dialog, Transition } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { Fragment, memo } from 'react';

import { ChatCredentialsPanel } from '#/components/ChatCredentialsPanel.js';

interface ChatCredentialsModalProps {
    open: boolean;
    /** Provider id from a bind card (e.g. `okx_cex`) — opens straight to its detail view. */
    provider?: string;
    /** A bind card's resume callback; see ChatCredentialsPanel. */
    resumeCallback?: string;
    onClose: () => void;
    onExited?: () => void;
}

/**
 * Host-side credential manager for in-chat bind cards. Rendered as a sibling of
 * the chat iframe in ChatEmbed.tsx (not inside it) so its `fixed inset-0`
 * backdrop covers the real browser viewport — an iframe's own `fixed`
 * positioning can only ever fill its own box. The in-chat credential tool just
 * asks the host to open this (apps/chat's requestHostOpenCredentials); the
 * settings modal renders the same ChatCredentialsPanel inline.
 */
export const ChatCredentialsModal = memo(function ChatCredentialsModal({
    open,
    provider,
    resumeCallback,
    onClose,
    onExited,
}: ChatCredentialsModalProps) {
    const { t } = useLingui();
    const { setRef } = useDisableScrollPassive();

    return (
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="relative z-modal" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    {/* Same bg-main/25 + backdrop-blur-sm dimming as ChatHistoryDrawer. */}
                    <div className="fixed inset-0 bg-main/25 backdrop-blur-sm" />
                </Transition.Child>

                <div
                    className="fixed inset-0 flex items-center justify-center p-4"
                    ref={(ref) => {
                        setRef(ref);
                    }}
                >
                    <Transition.Child
                        as={Fragment}
                        enter="transition ease-out duration-200"
                        enterFrom="opacity-0 scale-95"
                        enterTo="opacity-100 scale-100"
                        leave="transition ease-in duration-150"
                        leaveFrom="opacity-100 scale-100"
                        leaveTo="opacity-0 scale-95"
                    >
                        <Dialog.Panel className="flex max-h-[80vh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-bgModal md:w-[420px]">
                            <ChatCredentialsPanel
                                active={open}
                                provider={provider}
                                resumeCallback={resumeCallback}
                                bodyClassName="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 md:px-5"
                                renderHeader={({ title, onBack }) => (
                                    <div className="flex items-center gap-3 border-b border-line p-4 md:px-5">
                                        {onBack ? (
                                            <IconButton
                                                icon={ChevronLeftIcon}
                                                label={t`Back`}
                                                className="-ml-1.5 text-main"
                                                onClick={onBack}
                                            />
                                        ) : null}
                                        <Dialog.Title className="text-lg font-bold text-main">{title}</Dialog.Title>
                                        <CloseButton size="md" className="-mr-1.5 ml-auto" onClick={onClose} />
                                    </div>
                                )}
                            />
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
