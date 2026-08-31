'use client';

import { IconButton } from '@dimensiondev/ui/IconButton';
import { ResizableDivider } from '@dimensiondev/ui/ResizableDivider';
import { classNames } from '@dimensiondev/utils/classNames';
import { ArrowPathIcon, ArrowTopRightOnSquareIcon, CheckIcon, LinkIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef, useState } from 'react';

import { MediaViewerHistoryMenu } from '#/components/MediaViewerHistoryMenu.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { mediaViewerWidthAfterDelta, useMediaViewerStore } from '#/store/useMediaViewerStore.js';

const CLOSE_ANIMATION_MS = 300;

/**
 * Host-side pane that previews a sandbox-generated page (e.g. a Vercel
 * Sandbox URL the agent just built) next to the chat. Sits in the ChatEmbed
 * flex row. `data-media-viewer` lets the lg page shell grow to the viewport
 * so this pane can use the empty side margins and sit on the screen's right
 * edge instead of only shrinking the conversation. Version history lives in
 * the header so earlier previews stay reachable after the thread has scrolled.
 */
export const MediaViewerPanel = memo(function MediaViewerPanel() {
    const isOpen = useMediaViewerStore.use.isOpen();
    const url = useMediaViewerStore.use.url();
    const title = useMediaViewerStore.use.title();
    const entries = useMediaViewerStore.use.entries();
    const width = useMediaViewerStore.use.width();
    const refreshKey = useMediaViewerStore.use.refreshKey();
    const close = useMediaViewerStore.use.close();
    const clear = useMediaViewerStore.use.clear();
    const select = useMediaViewerStore.use.select();
    const refresh = useMediaViewerStore.use.refresh();
    const setWidth = useMediaViewerStore.use.setWidth();

    const [copied, handleCopy] = useCopyText(url, { enqueueSuccessMessage: false });
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isRendered, setIsRendered] = useState(isOpen);
    const [isResizing, setIsResizing] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const widthRef = useRef(width);
    if (!isResizing) widthRef.current = width;

    useEffect(() => {
        if (isOpen) {
            setIsRendered(true);
            return;
        }
        const timer = window.setTimeout(() => {
            setIsRendered(false);
            clear();
        }, CLOSE_ANIMATION_MS);
        return () => window.clearTimeout(timer);
    }, [isOpen, clear]);

    useEffect(() => {
        if (!isOpen) setIsRefreshing(false);
    }, [isOpen]);

    const handleRefresh = useCallback(() => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        refresh();
    }, [isRefreshing, refresh]);

    // Drag writes width on the node so React and persist are not on the
    // pointermove path; the open/close width transition is also suppressed
    // via data-resizing (set here, not on the next paint).
    const handleDragStart = useCallback(() => {
        panelRef.current?.setAttribute('data-resizing', '');
        setIsResizing(true);
    }, []);

    const handleResize = useCallback((delta: number) => {
        const parentWidth = panelRef.current?.parentElement?.clientWidth ?? window.innerWidth;
        widthRef.current = mediaViewerWidthAfterDelta(widthRef.current, delta, parentWidth);
        const panel = panelRef.current;
        if (panel) panel.style.width = `${widthRef.current}%`;
    }, []);

    const handleDragEnd = useCallback(() => {
        setWidth(widthRef.current);
        setIsResizing(false);
    }, [setWidth]);

    if (!isRendered && !isOpen) return null;

    return (
        <div
            ref={panelRef}
            data-media-viewer
            className={classNames(
                'flex h-full shrink-0 overflow-hidden bg-primaryBottom transition-[width] duration-300 ease-in-out data-[resizing]:duration-0',
                isOpen ? 'border-l border-line max-md:!w-full md:min-w-[320px]' : 'border-l-0',
            )}
            data-resizing={isResizing ? '' : undefined}
            style={{ width: isOpen ? `${isResizing ? widthRef.current : width}%` : 0 }}
        >
            <div className="flex size-full min-w-[320px]">
                <div className="hidden md:contents">
                    <ResizableDivider onResize={handleResize} onDragStart={handleDragStart} onDragEnd={handleDragEnd} />
                </div>
                <div className="flex h-full min-w-0 flex-1 flex-col">
                    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3 md:px-4">
                        <h2 className="min-w-0 flex-1 truncate text-sm font-medium text-main" title={title}>
                            {title}
                        </h2>
                        <div className="flex shrink-0 items-center gap-2">
                            {entries.length > 0 ? (
                                <MediaViewerHistoryMenu entries={entries} selectedUrl={url} onSelect={select} />
                            ) : null}
                            <IconButton
                                size={18}
                                tooltip={<Trans>Refresh</Trans>}
                                aria-label="Refresh"
                                onClick={handleRefresh}
                            >
                                <ArrowPathIcon
                                    width={18}
                                    height={18}
                                    className={classNames('text-second', isRefreshing ? 'animate-spin' : '')}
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
                            <IconButton size={18} tooltip={<Trans>Close</Trans>} aria-label="Close" onClick={close}>
                                <XMarkIcon width={18} height={18} className="text-second" />
                            </IconButton>
                        </div>
                    </div>
                    <div className="min-h-0 flex-1 bg-white">
                        {url ? (
                            <iframe
                                key={`${url}:${refreshKey}`}
                                title={title}
                                src={url}
                                className="size-full border-0"
                                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
                                onLoad={() => setIsRefreshing(false)}
                            />
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
});
