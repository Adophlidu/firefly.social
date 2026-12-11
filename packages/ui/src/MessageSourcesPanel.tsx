'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, memo, useCallback, useRef, useState } from 'react';

import { IconButton } from '#/IconButton.js';
import { chipFaviconCandidates } from '#/markdownLinkView.js';
import type { MessageSource } from '#/messageSources.js';
import { Tooltip } from '#/Tooltip.js';

export interface MessageSourcesPanelProps {
    open: boolean;
    sources: readonly MessageSource[];
    title: string;
    closeLabel: string;
    onClose: () => void;
    onExited?: () => void;
}

const SourceFavicon = memo(function SourceFavicon({ hostname, url }: { hostname: string; url: string }) {
    const [index, setIndex] = useState(0);
    const candidates = chipFaviconCandidates(url || hostname);
    const src = candidates[index];
    if (!src) return <GlobeIcon width={16} height={16} className="text-second shrink-0" />;
    return (
        // Google's favicon host is not on Next's image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt=""
            aria-hidden
            width={16}
            height={16}
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            // White backing keeps dark transparent favicons visible on the dark theme.
            className="size-4 shrink-0 rounded-sm bg-white"
            onError={() => setIndex((current) => current + 1)}
        />
    );
});

/** Right-side drawer listing every link an assistant reply points at; styled like ChatHistoryDrawer. */
export const MessageSourcesPanel = memo(function MessageSourcesPanel({
    open,
    sources,
    title,
    closeLabel,
    onClose,
    onExited,
}: MessageSourcesPanelProps) {
    const { setRef } = useDisableScrollPassive();
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    // Embedded in a host page, the iframe's ⋯ menu restores focus to its button a frame
    // after opening us; Headless UI reads that move into the iframe as an outside click.
    // The backdrop covers the iframe, so the user never focuses it: take focus back instead.
    const handleDialogClose = useCallback(() => {
        if (document.activeElement instanceof HTMLIFrameElement) {
            closeButtonRef.current?.focus();
            return;
        }
        onClose();
    }, [onClose]);

    return (
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="z-modal relative" onClose={handleDialogClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="bg-main/25 fixed inset-0 backdrop-blur-sm" />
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
                        <Dialog.Panel className="border-line bg-primaryBottom flex h-full w-[420px] max-w-full flex-col border-l md:min-w-[420px]">
                            <div className="flex items-center gap-4 p-4 md:px-6">
                                <Tooltip content={closeLabel} placement="bottom">
                                    <IconButton
                                        ref={closeButtonRef}
                                        icon={CloseIcon}
                                        label={closeLabel}
                                        className="text-main"
                                        onClick={onClose}
                                    />
                                </Tooltip>
                                <Dialog.Title className="text-main text-lg font-bold">{title}</Dialog.Title>
                            </div>

                            <ul className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
                                {sources.map((source) => (
                                    <li key={source.url}>
                                        <a
                                            href={source.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hover:bg-lightBg focus-visible:bg-lightBg flex flex-col gap-1 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-none"
                                        >
                                            <span className="text-second flex min-w-0 items-center gap-2 text-xs">
                                                <SourceFavicon hostname={source.hostname} url={source.url} />
                                                <span className="truncate">{source.hostname}</span>
                                            </span>
                                            <span className="text-main line-clamp-2 text-sm font-bold leading-5">
                                                {source.title}
                                            </span>
                                            {source.description ? (
                                                <span className="text-second line-clamp-2 text-xs">
                                                    {source.description}
                                                </span>
                                            ) : null}
                                            <span className="text-third truncate text-[11px] leading-4">
                                                {source.url}
                                            </span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
