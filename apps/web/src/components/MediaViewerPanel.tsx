'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ResizableDivider } from '@dimensiondev/ui/ResizableDivider';
import { classNames } from '@dimensiondev/utils/classNames';
import { Dialog, Transition } from '@headlessui/react';
import { ArrowPathIcon, ArrowTopRightOnSquareIcon, CheckIcon, LinkIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { Fragment, memo, useCallback, useEffect, useState } from 'react';

import { useCopyText } from '#/hooks/useCopyText.js';
import { useMediaViewerStore } from '#/store/useMediaViewerStore.js';

/**
 * Host-side drawer that previews a sandbox-generated page (e.g. a Vercel
 * Sandbox URL the agent just built) next to the chat. Slides in from the
 * right the same way ChatHistoryDrawer.tsx does — rendered as a sibling of
 * the chat iframe, not inside it, so its `fixed inset-0` covers the real
 * browser viewport — rather than firefly-chatbot's persistent split layout.
 * Ported from firefly-chatbot's HtmlPreviewer, simplified: no layout switch,
 * no version history, no HTML-string mode — this repo's agent only ever
 * hands back a URL to review.
 */
export const MediaViewerPanel = memo(function MediaViewerPanel() {
    const { setRef } = useDisableScrollPassive();
    const isOpen = useMediaViewerStore.use.isOpen();
    const url = useMediaViewerStore.use.url();
    const title = useMediaViewerStore.use.title();
    const width = useMediaViewerStore.use.width();
    const refreshKey = useMediaViewerStore.use.refreshKey();
    const close = useMediaViewerStore.use.close();
    const clear = useMediaViewerStore.use.clear();
    const refresh = useMediaViewerStore.use.refresh();
    const setWidth = useMediaViewerStore.use.setWidth();

    const [copied, handleCopy] = useCopyText(url, { enqueueSuccessMessage: false });
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!isOpen) setIsRefreshing(false);
    }, [isOpen]);

    const handleRefresh = useCallback(() => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        refresh();
    }, [isRefreshing, refresh]);

    // Dragging the divider left grows the (right-side) panel.
    const handleResize = useCallback(
        (delta: number) => setWidth(width - (delta / window.innerWidth) * 100),
        [width, setWidth],
    );

    return (
        <Transition.Root show={isOpen} as={Fragment} afterLeave={clear}>
            <Dialog as="div" className="relative z-modal" onClose={close}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-main/25 backdrop-blur-sm" />
                </Transition.Child>

                <div
                    className="fixed inset-0 flex justify-end"
                    ref={(ref) => {
                        setRef(ref);
                    }}
                >
                    <Transition.Child
                        as={Fragment}
                        enter="transition ease-in-out duration-300 transform"
                        enterFrom="translate-x-full"
                        enterTo="translate-x-0"
                        leave="transition ease-in-out duration-300 transform"
                        leaveFrom="translate-x-0"
                        leaveTo="translate-x-full"
                    >
                        <Dialog.Panel
                            className="flex h-full"
                            style={{ width: `${width}vw`, minWidth: 320, maxWidth: '90vw' }}
                        >
                            <ResizableDivider onResize={handleResize} />
                            <div className="flex h-full min-w-0 flex-1 flex-col border-l border-line bg-primaryBottom">
                                <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3 md:px-4">
                                    <Dialog.Title
                                        className="min-w-0 flex-1 truncate text-sm font-medium text-main"
                                        title={title}
                                    >
                                        {title}
                                    </Dialog.Title>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <IconButton
                                            size={18}
                                            tooltip={<Trans>Refresh</Trans>}
                                            aria-label="Refresh"
                                            onClick={handleRefresh}
                                        >
                                            <ArrowPathIcon
                                                width={18}
                                                height={18}
                                                className={classNames(
                                                    'text-second',
                                                    isRefreshing ? 'animate-spin' : '',
                                                )}
                                            />
                                        </IconButton>
                                        <IconButton
                                            size={18}
                                            tooltip={copied ? <Trans>Copied</Trans> : <Trans>Copy link</Trans>}
                                            aria-label={copied ? 'Copied' : 'Copy link'}
                                            onClick={() => handleCopy(url)}
                                        >
                                            {copied ? (
                                                <CheckIcon width={18} height={18} className="text-second" />
                                            ) : (
                                                <LinkIcon width={18} height={18} className="text-second" />
                                            )}
                                        </IconButton>
                                        <IconButton
                                            size={18}
                                            tooltip={<Trans>Open in new tab</Trans>}
                                            aria-label="Open in new tab"
                                            onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
                                        >
                                            <ArrowTopRightOnSquareIcon width={18} height={18} className="text-second" />
                                        </IconButton>
                                        <IconButton
                                            size={18}
                                            tooltip={<Trans>Close</Trans>}
                                            aria-label="Close"
                                            onClick={close}
                                        >
                                            <XMarkIcon width={18} height={18} className="text-second" />
                                        </IconButton>
                                    </div>
                                </div>
                                <div className="min-h-0 flex-1 bg-white">
                                    {url ? (
                                        <iframe
                                            key={refreshKey}
                                            title={title}
                                            src={url}
                                            className="size-full border-0"
                                            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
                                            onLoad={() => setIsRefreshing(false)}
                                        />
                                    ) : null}
                                </div>
                            </div>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
