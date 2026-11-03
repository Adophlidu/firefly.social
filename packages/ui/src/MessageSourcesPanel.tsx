'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useEffect, useState } from 'react';

import { IconButton } from '#/IconButton.js';
import { chipFaviconUrl } from '#/markdownLinkView.js';
import type { MessageSource } from '#/messageSources.js';
import { Tooltip } from '#/Tooltip.js';

export interface MessageSourcesPanelProps {
    sources: readonly MessageSource[];
    title: string;
    closeLabel: string;
    onClose: () => void;
    className?: string;
}

const SourceFavicon = memo(function SourceFavicon({ hostname }: { hostname: string }) {
    const [failed, setFailed] = useState(false);
    const src = chipFaviconUrl(hostname);
    if (failed || !src) return <GlobeIcon width={16} height={16} className="text-second shrink-0" />;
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
            className="size-4 shrink-0 rounded-sm"
            onError={() => setFailed(true)}
        />
    );
});

/** Side panel listing every link an assistant reply points at. Escape closes it. */
export const MessageSourcesPanel = memo(function MessageSourcesPanel({
    sources,
    title,
    closeLabel,
    onClose,
    className,
}: MessageSourcesPanelProps) {
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            // A menu or modal that handled this Escape closes alone.
            if (event.key === 'Escape' && !event.defaultPrevented) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return (
        <aside
            aria-label={title}
            className={cn(
                'border-line bg-primaryBottom shadow-popover flex min-h-0 flex-col overflow-hidden rounded-2xl border',
                className,
            )}
        >
            <div className="border-line flex shrink-0 items-center justify-between gap-2 border-b py-3 pl-4 pr-2">
                <h2 className="text-main text-medium font-bold leading-[22px]">{title}</h2>
                <IconButton icon={CloseIcon} label={closeLabel} size="sm" className="text-main" onClick={onClose} />
            </div>
            <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
                {sources.map((source) => (
                    <li key={source.url}>
                        <Tooltip content={source.url} placement="bottom" className="break-all">
                            <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:bg-lightBg flex flex-col gap-1 rounded-xl px-3 py-2.5 transition-colors"
                            >
                                <span className="text-second flex min-w-0 items-center gap-2 text-[13px] leading-[18px]">
                                    <SourceFavicon hostname={source.hostname} />
                                    <span className="truncate">{source.hostname}</span>
                                </span>
                                <span className="text-main line-clamp-2 text-sm font-bold leading-5">
                                    {source.title}
                                </span>
                                {source.description ? (
                                    <span className="text-second line-clamp-2 text-[13px] leading-[18px]">
                                        {source.description}
                                    </span>
                                ) : null}
                            </a>
                        </Tooltip>
                    </li>
                ))}
            </ul>
        </aside>
    );
});
