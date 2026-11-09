'use client';

import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { t } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { type ComponentType, memo, useEffect, useMemo, useRef, useState } from 'react';

import { useChatArtifacts } from '#/hooks/useChatArtifacts.js';
import type { ChatArtifactRow } from '#/libs/ChatSessionsApi.js';

const SEARCH_DEBOUNCE_MS = 300;

const KIND_ICONS: Readonly<Record<string, ComponentType<{ className?: string }>>> = {
    image: ImageIcon,
    pdf: DocumentIcon,
    spreadsheet: TableIcon,
    document: DocumentTextIcon,
    presentation: ChartBarIcon,
    html: GlobeIcon,
    text: DocumentTextIcon,
    data: CodeIcon,
};

function kindLabel(kind: string) {
    switch (kind) {
        case 'image':
            return t`Image`;
        case 'pdf':
            return t`PDF`;
        case 'spreadsheet':
            return t`Spreadsheet`;
        case 'document':
            return t`Document`;
        case 'presentation':
            return t`Presentation`;
        case 'html':
            return t`Web page`;
        case 'text':
            return t`Text`;
        case 'data':
            return t`Data`;
        default:
            return t`File`;
    }
}

function ArtifactThumbnail({ artifact }: { artifact: ChatArtifactRow }) {
    const [failed, setFailed] = useState(false);
    if (artifact.thumbnail && !failed) {
        return (
            // An inline data URL from the agent; next/image has nothing to optimize.
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={artifact.thumbnail}
                alt=""
                loading="lazy"
                className="size-full rounded-lg object-cover"
                onError={() => setFailed(true)}
            />
        );
    }
    const KindIcon = KIND_ICONS[artifact.kind] ?? DocumentIcon;
    return <KindIcon className="size-5" />;
}

interface ArtifactPickerProps {
    onPick: (artifact: ChatArtifactRow) => void;
    onViewAll: () => void;
}

const ArtifactPicker = memo(function ArtifactPicker({ onPick, onViewAll }: ArtifactPickerProps) {
    const { t: translate, i18n } = useLingui();
    const [query, setQuery] = useState('');
    const trimmedQuery = query.trim();
    const debouncedQuery = useDebouncedValue(trimmedQuery, SEARCH_DEBOUNCE_MS);
    const { data, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useChatArtifacts(debouncedQuery);
    // A file added since the first page shifts the cursor, so a later page can repeat a row.
    const items = useMemo(() => {
        const rows = data?.pages.flatMap((page) => page.artifacts);
        return rows && [...new Map(rows.map((row) => [row.artifactId, row])).values()];
    }, [data]);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const showList = !isError && !!items && trimmedQuery === debouncedQuery;

    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !hasNextPage || !showList) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
            },
            { root: scrollerRef.current, rootMargin: '200px' },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [fetchNextPage, hasNextPage, items?.length, showList]);

    const renderList = () => {
        if (isError) {
            return (
                <NoResultsFallback
                    className="py-20"
                    message={<Trans>Could not load your files.</Trans>}
                    action={
                        <ActionButton
                            variant="secondary"
                            size="sm"
                            className="w-auto flex-none"
                            onClick={() => void refetch()}
                        >
                            <Trans>Retry</Trans>
                        </ActionButton>
                    }
                />
            );
        }
        if (!showList) {
            return (
                <div role="status" aria-busy className="flex flex-col">
                    {Array.from({ length: 6 }, (_, index) => (
                        <div key={index} className="flex items-center gap-3 px-3 py-2.5">
                            <Skeleton className="size-10 shrink-0 rounded-lg" />
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <Skeleton className="h-4 w-1/2" />
                                <Skeleton className="h-3 w-1/4" />
                            </div>
                        </div>
                    ))}
                </div>
            );
        }
        if (!items.length && !hasNextPage) {
            return (
                <NoResultsFallback
                    className="py-20"
                    message={
                        trimmedQuery ? <Trans>No files match “{trimmedQuery}”.</Trans> : <Trans>No files yet</Trans>
                    }
                />
            );
        }
        return (
            <>
                <ul>
                    {items.map((artifact) => (
                        <li key={artifact.artifactId}>
                            <button
                                type="button"
                                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-lightBg"
                                onClick={() => onPick(artifact)}
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lightBg text-second group-hover:bg-bg">
                                    <ArtifactThumbnail artifact={artifact} />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate text-medium font-bold text-main">{artifact.title}</span>
                                    <span className="truncate text-xs text-second">
                                        {kindLabel(artifact.kind)} · {formatFileSize(artifact.sizeBytes)}
                                    </span>
                                </span>
                                <span className="shrink-0 text-xs text-second max-sm:hidden">
                                    {formatRelativeTime(artifact.updatedAt, { locale: i18n.locale })}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
                {hasNextPage ? (
                    <div ref={sentinelRef} className="flex justify-center py-6">
                        {isFetchingNextPage ? <LoadingIcon size="md" className="text-second" /> : null}
                    </div>
                ) : null}
            </>
        );
    };

    return (
        <div className="flex h-[70dvh] flex-col text-left md:h-[520px]">
            <div className="shrink-0 px-4 pb-3">
                <div className="flex h-9 items-center rounded-full bg-lightBg pl-3 pr-1">
                    <SearchIcon className="size-4 shrink-0 text-second" />
                    <SearchInput
                        value={query}
                        placeholder={translate`Search files`}
                        className="h-9 pl-2 text-medium text-main"
                        onChange={(event) => setQuery(event.currentTarget.value)}
                        onClear={() => setQuery('')}
                    />
                </div>
            </div>
            <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto px-2">
                {renderList()}
            </div>
            <div className="flex shrink-0 justify-end border-t border-line px-4 py-3">
                <ActionButton variant="secondary" size="sm" className="w-auto flex-none" onClick={onViewAll}>
                    <Trans>View all</Trans>
                </ActionButton>
            </div>
        </div>
    );
});

interface ChatArtifactPickerModalProps extends ArtifactPickerProps {
    open: boolean;
    onClose: () => void;
    onExited: () => void;
}

/** The library as a plain list over a thread: picking a file attaches it to the composer, like choosing one from disk. */
export const ChatArtifactPickerModal = memo(function ChatArtifactPickerModal({
    open,
    onClose,
    onExited,
    ...picker
}: ChatArtifactPickerModalProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            onExited={onExited}
            title={<Trans>Artifacts</Trans>}
            enableClose
            className="w-[520px] max-w-[calc(100vw-32px)]"
            panelClassName="p-0"
        >
            <ArtifactPicker {...picker} />
        </Modal>
    );
});
