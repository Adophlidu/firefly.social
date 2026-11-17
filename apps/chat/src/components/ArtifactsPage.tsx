'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { GridIcon } from '@dimensiondev/icons/GridIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { UploadIcon } from '@dimensiondev/icons/UploadIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { Trans, useLingui } from '@lingui/react/macro';
import { useRouter } from 'next/navigation.js';
import { type ChangeEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { ArtifactDropOverlay } from '#/components/ArtifactDropOverlay.js';
import { type ArtifactAction, ArtifactItem, type ArtifactView } from '#/components/ArtifactItem.js';
import { ArtifactLibraryMenu } from '#/components/ArtifactLibraryMenu.js';
import { ArtifactUploadItem, type ArtifactUploadJob } from '#/components/ArtifactUploadList.js';
import { useArtifacts } from '#/hooks/useArtifacts.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { ApiError } from '#/lib/api.js';
import { setPendingArtifactAttachment, toArtifactAttachmentRef } from '#/lib/artifactHandoff.js';
import {
    type Artifact,
    ARTIFACT_ACCEPT,
    type ArtifactFilters,
    type ArtifactSort,
    countArtifactKinds,
    deleteArtifact,
    downloadArtifact,
    filterArtifacts,
    isAcceptedArtifactFile,
    isArtifactFilterActive,
    MAX_ARTIFACT_BYTES,
    orderArtifactsWithUploads,
    presentArtifact,
    renameArtifact,
    sortArtifacts,
    uploadArtifact,
    uploadArtifactVersion,
} from '#/lib/artifacts.js';
import { ARTIFACT_VIEW_STORAGE_KEY } from '#/lib/artifactViewPreference.js';
import { resolveAttachmentMediaType } from '#/lib/chatAttachments.js';
import { requestHostOpenChat, requestHostOpenFilePreview } from '#/lib/iframeBridge.js';

type ArtifactsTab = 'yours' | 'shared';

const SORT_STORAGE_KEY = 'firefly-chat:artifacts-sort';
const FILTER_PAGE_TARGET = 12;

const EMPTY_FILTERS: ArtifactFilters = { kinds: [], createdWithin: 'any' };

function readStored<const T extends string>(key: string, allowed: readonly T[], fallback: NoInfer<T>): T {
    try {
        const value = window.localStorage.getItem(key);
        return allowed.includes(value as T) ? (value as T) : fallback;
    } catch {
        return fallback;
    }
}

function writeStored(key: string, value: string) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // Storage blocked: the choice lasts for this visit only.
    }
}

function dragHasFiles(dataTransfer: DataTransfer | null): dataTransfer is DataTransfer {
    return !!dataTransfer && Array.from(dataTransfer.types).includes('Files');
}

function publishArtifactView(view: ArtifactView) {
    document.documentElement.setAttribute('data-artifacts-view', view);
}

// Three columns only while this iframe is about as wide as the maximized app
// shell. The shell caps at 1265px beside a 289px sidebar, so the iframe tops
// out near 976px. `lg` in this app is 1280px and never matches there, which
// left the wide grid on two columns. 900px keeps three columns for that shell
// and a window only slightly under it; anything narrower goes back to two.
const ARTIFACT_GRID_CLASS = 'grid grid-cols-1 gap-4 sm:grid-cols-2 min-[900px]:grid-cols-3';

function ArtifactSkeleton({ view, pending = false }: { view: ArtifactView; pending?: boolean }) {
    if (view === 'grid') {
        return (
            <ul className={ARTIFACT_GRID_CLASS} data-artifact-skeleton={pending ? 'grid' : undefined} aria-busy>
                {Array.from({ length: 6 }, (_, index) => (
                    <li key={index} className="overflow-hidden rounded-2xl border border-line">
                        <Skeleton className="aspect-[16/10] w-full rounded-none" />
                        <div className="flex items-center gap-2 p-3">
                            <Skeleton className="size-9 shrink-0 rounded-lg" />
                            <div className="flex flex-1 flex-col gap-2">
                                <Skeleton className="h-4 w-2/3" />
                                <Skeleton className="h-3 w-1/3" />
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        );
    }
    return (
        <ul className="flex flex-col gap-1" data-artifact-skeleton={pending ? 'list' : undefined} aria-busy>
            {Array.from({ length: 6 }, (_, index) => (
                <li key={index} className="flex items-center gap-3 px-3 py-2.5">
                    <Skeleton className="size-10 shrink-0 rounded-lg" />
                    <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-1/4" />
                    </div>
                </li>
            ))}
        </ul>
    );
}

interface PendingDelete {
    artifact: Artifact;
}

export function ArtifactsPage({ embedded }: { embedded: boolean }) {
    const { t, i18n } = useLingui();
    const router = useRouter();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [tab, setTab] = useState<ArtifactsTab>('yours');
    const [query, setQuery] = useState('');
    const [view, setView] = useState<ArtifactView>('grid');
    const [sort, setSort] = useState<ArtifactSort>('updated');
    const [filters, setFilters] = useState<ArtifactFilters>(EMPTY_FILTERS);
    // False until localStorage is applied, so the server HTML matches hydration.
    // A saved list view is shown by CSS until then (see globals.css).
    const [viewReady, setViewReady] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [uploads, setUploads] = useState<ArtifactUploadJob[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    // Keep the artifact after close so the exit transition does not flash an empty title.
    const [dialog, setDialog] = useState<{ open: boolean; pending: PendingDelete | null }>({
        open: false,
        pending: null,
    });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const versionInputRef = useRef<HTMLInputElement>(null);
    const versionTargetRef = useRef<Artifact | null>(null);
    const filesRef = useRef<HTMLDivElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);
    // The cursor a filter fill already requested. Reset when the list or the filter changes
    // so a failed page is not requested again in a loop; scrolling still retries.
    const fillCursor = useRef<string | null>(null);
    const [fillPaused, setFillPaused] = useState(false);

    // Before paint, so the post-hydration frame is already the saved layout.
    // Reading in render would disagree with the server HTML.
    useLayoutEffect(() => {
        const storedView = readStored(ARTIFACT_VIEW_STORAGE_KEY, ['grid', 'list'], 'grid');
        setView(storedView);
        setSort(readStored(SORT_STORAGE_KEY, ['updated', 'created', 'name'], 'updated'));
        publishArtifactView(storedView);
        setViewReady(true);
    }, []);

    // Sharing is not built yet, so "Shared with you" has nothing to load.
    const { items, error, hasMore, nextCursor, isLoadingMore, isSearching, loadMore, retry, upsert, remove } =
        useArtifacts({
            enabled: tab === 'yours',
            query,
        });
    const filtersActive = isArtifactFilterActive(filters);
    const kindCounts = useMemo(
        () => countArtifactKinds(items ?? [], filters.createdWithin),
        [filters.createdWithin, items],
    );
    const sorted = useMemo(() => {
        if (!items) return undefined;
        return sortArtifacts(filterArtifacts(items, filters), sort, i18n.locale);
    }, [filters, i18n.locale, items, sort]);

    const goToChat = () => {
        if (embedded) requestHostOpenChat();
        else router.push('/');
    };

    const changeView = (next: ArtifactView) => {
        setView(next);
        writeStored(ARTIFACT_VIEW_STORAGE_KEY, next);
        publishArtifactView(next);
    };

    const changeSort = (next: ArtifactSort) => {
        setSort(next);
        writeStored(SORT_STORAGE_KEY, next);
    };

    const openArtifact = useCallback(
        (artifact: Artifact) => presentArtifact(artifact, { embedded, preview: requestHostOpenFilePreview }),
        [embedded],
    );

    const handleAction = useCallback(
        (artifact: Artifact, action: ArtifactAction) => {
            if (action === 'delete') {
                setDialog({ open: true, pending: { artifact } });
                return;
            }
            if (action === 'replace') {
                if (busyId) return;
                versionTargetRef.current = artifact;
                versionInputRef.current?.click();
                return;
            }
            if (action === 'ask') {
                const ref = toArtifactAttachmentRef(artifact);
                if (embedded) {
                    requestHostOpenChat({ artifact: ref });
                } else {
                    setPendingArtifactAttachment(ref);
                    router.push('/');
                }
                return;
            }
            if (busyId) return;
            setBusyId(artifact.artifactId);
            const task = action === 'open' ? openArtifact(artifact) : downloadArtifact(artifact);
            void task
                .catch(() => enqueueSnackbar(t`Could not open that file. Try again.`, { variant: 'error' }))
                .finally(() => setBusyId(null));
        },
        [busyId, embedded, enqueueSnackbar, openArtifact, router, t],
    );

    /** Says why a file cannot be uploaded, and returns false, before any request is made. */
    const canUpload = useCallback(
        (file: File) => {
            if (!isAcceptedArtifactFile(file.name)) {
                enqueueSnackbar(t`${file.name}: this file type isn't supported.`, { variant: 'error' });
                return false;
            }
            if (file.size === 0 || file.size > MAX_ARTIFACT_BYTES) {
                enqueueSnackbar(t`${file.name}: files must be under 25 MB and not empty.`, { variant: 'error' });
                return false;
            }
            return true;
        },
        [enqueueSnackbar, t],
    );

    const handleVersionFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        const artifact = versionTargetRef.current;
        versionTargetRef.current = null;
        if (!file || !artifact || !canUpload(file)) return;
        const typed = file.type ? file : new Blob([file], { type: resolveAttachmentMediaType(file) });
        setBusyId(artifact.artifactId);
        void uploadArtifactVersion(artifact.artifactId, typed, { filename: file.name })
            .then(({ artifact: updated, created }) => {
                if (!created) {
                    enqueueSnackbar(t`That file is the same as the latest version.`, { variant: 'info' });
                    return;
                }
                upsert(updated);
            })
            .catch((uploadError: unknown) => {
                enqueueSnackbar(
                    uploadError instanceof ApiError && uploadError.status === 415
                        ? t`${file.name}: this file type isn't supported.`
                        : t`Could not upload ${file.name}.`,
                    { variant: 'error' },
                );
            })
            .finally(() => setBusyId(null));
    };

    const closeDialog = () => setDialog((current) => ({ ...current, open: false }));

    const handleRename = useCallback(
        (artifact: Artifact, title: string) => {
            upsert({ ...artifact, title });
            void renameArtifact(artifact.artifactId, title)
                .then(upsert)
                .catch(() => {
                    upsert(artifact);
                    enqueueSnackbar(t`Could not rename that file.`, { variant: 'error' });
                });
        },
        [enqueueSnackbar, t, upsert],
    );

    const confirmDelete = () => {
        const pending = dialog.pending;
        closeDialog();
        if (!pending) return;
        remove(pending.artifact.artifactId);
        void deleteArtifact(pending.artifact.artifactId).catch(() => {
            upsert(pending.artifact);
            enqueueSnackbar(t`Could not delete that file.`, { variant: 'error' });
        });
    };

    const uploadFiles = useCallback(
        (files: readonly File[]) => {
            const accepted: File[] = [];
            for (const file of files) {
                if (canUpload(file)) accepted.push(file);
            }

            if (!accepted.length) return;

            setTab('yours');
            const jobs = accepted.map((file) => ({
                id: crypto.randomUUID(),
                file,
                filename: file.name,
            }));
            setUploads((current) => [
                ...current,
                ...jobs.map((job) => ({ id: job.id, filename: job.filename, progress: null })),
            ]);

            // Each file posts on its own. Waiting in a loop would upload them one at a time.
            void Promise.all(
                jobs.map(async (job) => {
                    const typed = job.file.type
                        ? job.file
                        : new Blob([job.file], { type: resolveAttachmentMediaType(job.file) });
                    try {
                        const artifact = await uploadArtifact(typed, {
                            filename: job.filename,
                            source: 'library',
                            onProgress: (fraction) => {
                                const percent = Math.round(fraction * 100);
                                setUploads((current) => {
                                    const existing = current.find((item) => item.id === job.id);
                                    if (!existing || Math.round((existing.progress ?? -1) * 100) === percent) {
                                        return current;
                                    }
                                    return current.map((item) =>
                                        item.id === job.id ? { ...item, progress: percent / 100 } : item,
                                    );
                                });
                            },
                        });
                        upsert(artifact);
                    } catch (uploadError) {
                        enqueueSnackbar(
                            uploadError instanceof ApiError && uploadError.status === 415
                                ? t`${job.filename}: this file type isn't supported.`
                                : t`Could not upload ${job.filename}.`,
                            { variant: 'error' },
                        );
                    } finally {
                        setUploads((current) => current.filter((item) => item.id !== job.id));
                    }
                }),
            );
        },
        [canUpload, enqueueSnackbar, t, upsert],
    );

    const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
        const files = [...(event.target.files ?? [])];
        // Picking the same file again must fire `change` again.
        event.target.value = '';
        uploadFiles(files);
    };

    // The listener covers the whole iframe, including gaps the page box does not.
    // Without preventDefault the browser opens the dropped file instead.
    useEffect(() => {
        // dragleave also fires while moving across child elements, and file drags
        // often report no relatedTarget. Wait briefly so a following dragover can cancel it.
        let leftTimer = 0;
        const onDragOver = (event: DragEvent) => {
            if (!dragHasFiles(event.dataTransfer)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            window.clearTimeout(leftTimer);
            setIsDragging(true);
        };
        const onDragLeave = () => {
            window.clearTimeout(leftTimer);
            leftTimer = window.setTimeout(() => setIsDragging(false), 80);
        };
        const onDrop = (event: DragEvent) => {
            if (!dragHasFiles(event.dataTransfer)) return;
            event.preventDefault();
            window.clearTimeout(leftTimer);
            setIsDragging(false);
            uploadFiles([...event.dataTransfer.files]);
        };
        document.addEventListener('dragover', onDragOver);
        document.addEventListener('dragleave', onDragLeave);
        document.addEventListener('drop', onDrop);
        return () => {
            window.clearTimeout(leftTimer);
            document.removeEventListener('dragover', onDragOver);
            document.removeEventListener('dragleave', onDragLeave);
            document.removeEventListener('drop', onDrop);
        };
    }, [uploadFiles]);

    const libraryClassName = view === 'grid' ? ARTIFACT_GRID_CLASS : 'flex flex-col gap-1';
    // Uploads share this list, in the slot the finished file will take, so the row does not jump.
    // They stay visible while a filter is on so their progress is not hidden.
    const showLibrary = tab === 'yours' && !error && !!sorted && !isSearching;
    const libraryRows = useMemo(
        () => (sorted ? orderArtifactsWithUploads(uploads, sorted, sort, i18n.locale) : []),
        [i18n.locale, sort, sorted, uploads],
    );
    const filterKey = `${filters.createdWithin}:${filters.kinds.join(',')}`;

    useEffect(() => {
        fillCursor.current = null;
        setFillPaused(false);
    }, [filterKey]);

    useEffect(() => {
        if (items !== undefined) return;
        fillCursor.current = null;
        setFillPaused(false);
    }, [items]);

    // A filter only sees rows loaded so far. Keep paging until a screenful matches.
    useEffect(() => {
        const cursor = nextCursor;
        if (!cursor || !filtersActive || fillPaused || isLoadingMore) return;
        if ((sorted?.length ?? 0) >= FILTER_PAGE_TARGET) return;
        if (fillCursor.current === cursor) return;
        fillCursor.current = cursor;
        void loadMore().then((result) => {
            if (result === 'error') setFillPaused(true);
        });
    }, [fillPaused, filtersActive, isLoadingMore, loadMore, nextCursor, sorted]);

    useEffect(() => {
        const sentinel = sentinelRef.current;
        const root = filesRef.current;
        if (!sentinel || !root || !hasMore) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) void loadMore();
            },
            { root },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, libraryRows.length, loadMore, showLibrary]);

    const resumeFill = () => {
        fillCursor.current = null;
        setFillPaused(false);
    };
    const renderUploads = (jobs: readonly ArtifactUploadJob[]) =>
        jobs.map((job) => <ArtifactUploadItem key={job.id} job={job} view={view} />);

    const renderBody = () => {
        if (tab === 'shared') {
            return (
                <NoResultsFallback
                    message={<Trans>Nothing shared with you yet</Trans>}
                    description={<Trans>Files other people share with you will appear here.</Trans>}
                />
            );
        }
        if (error) {
            return (
                <NoResultsFallback
                    message={<Trans>Could not load your files.</Trans>}
                    action={
                        <ActionButton variant="secondary" size="sm" className="w-auto flex-none" onClick={retry}>
                            <Trans>Retry</Trans>
                        </ActionButton>
                    }
                />
            );
        }
        if (!showLibrary || !sorted) {
            // Both shapes are in the SSR shell; CSS shows the saved one.
            if (!viewReady) {
                return (
                    <>
                        <ArtifactSkeleton view="grid" pending />
                        <ArtifactSkeleton view="list" pending />
                    </>
                );
            }
            return <ArtifactSkeleton view={view} />;
        }
        if (!libraryRows.length) {
            if (hasMore) {
                return (
                    <div ref={sentinelRef} className="flex justify-center py-6">
                        {fillPaused ? (
                            <ActionButton
                                variant="secondary"
                                size="sm"
                                className="w-auto flex-none"
                                onClick={resumeFill}
                            >
                                <Trans>Retry</Trans>
                            </ActionButton>
                        ) : (
                            <LoadingIcon size="md" className="text-second" />
                        )}
                    </div>
                );
            }
            if (query.trim() && (items?.length ?? 0) === 0) {
                return <NoResultsFallback message={<Trans>No files match “{query.trim()}”.</Trans>} />;
            }
            if (filtersActive) {
                return <NoResultsFallback message={<Trans>No files match these filters.</Trans>} />;
            }
            return (
                <NoResultsFallback
                    message={<Trans>No files yet</Trans>}
                    description={
                        <Trans>
                            Drop files here, attach them in a chat, or upload them. Files Firefly AI saves for you
                            appear here too.
                        </Trans>
                    }
                />
            );
        }
        return (
            <>
                <ul className={libraryClassName}>
                    {libraryRows.map((row) =>
                        row.kind === 'upload' ? (
                            <ArtifactUploadItem key={row.job.id} job={row.job} view={view} />
                        ) : (
                            <ArtifactItem
                                key={row.artifact.artifactId}
                                artifact={row.artifact}
                                view={view}
                                busy={busyId === row.artifact.artifactId}
                                onAction={handleAction}
                                onRename={handleRename}
                            />
                        ),
                    )}
                </ul>
                {!sorted.length && !hasMore && query.trim() && (items?.length ?? 0) === 0 ? (
                    <NoResultsFallback message={<Trans>No files match “{query.trim()}”.</Trans>} />
                ) : !sorted.length && !hasMore && filtersActive ? (
                    <NoResultsFallback message={<Trans>No files match these filters.</Trans>} />
                ) : null}
                {hasMore ? (
                    <div ref={sentinelRef} className="flex justify-center py-6">
                        {isLoadingMore ? <LoadingIcon size="md" className="text-second" /> : null}
                    </div>
                ) : null}
            </>
        );
    };

    const pendingDialog = dialog.pending;

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-primaryBottom">
            <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col">
                <div className="flex shrink-0 flex-col gap-6 px-4 pt-6 md:px-8 md:pt-10">
                    <header className="flex items-center gap-2">
                        <IconButton
                            icon={ArrowLeftIcon}
                            label={t`Back to chat`}
                            className="text-main"
                            onClick={goToChat}
                        />
                        <h1 className="min-w-0 flex-1 truncate text-2xl font-bold text-main">
                            <Trans>Artifacts</Trans>
                        </h1>
                        <ActionButton
                            size="sm"
                            className="w-auto flex-none gap-1.5 px-3"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadIcon className="size-4" />
                            <Trans>Upload</Trans>
                        </ActionButton>
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept={ARTIFACT_ACCEPT}
                            className="hidden"
                            onChange={handleFiles}
                        />
                        <input
                            ref={versionInputRef}
                            type="file"
                            accept={ARTIFACT_ACCEPT}
                            className="hidden"
                            onChange={handleVersionFile}
                        />
                    </header>

                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                        <Tabs value={tab} onChange={setTab} variant="subtle">
                            <Tab value="yours">
                                <Trans>Yours</Trans>
                            </Tab>
                            <Tab value="shared">
                                <Trans>Shared with you</Trans>
                            </Tab>
                        </Tabs>
                        <div className="flex items-center gap-2 md:ml-auto">
                            <div className="flex h-9 min-w-0 flex-1 items-center rounded-full bg-lightBg pl-3 pr-1 md:w-64 md:flex-none">
                                <SearchIcon className="size-4 shrink-0 text-second" />
                                <SearchInput
                                    value={query}
                                    disabled={tab !== 'yours'}
                                    placeholder={t`Search files`}
                                    className="h-9 pl-2 text-medium text-main"
                                    onChange={(event) => setQuery(event.currentTarget.value)}
                                    onClear={() => setQuery('')}
                                />
                            </div>
                            <ArtifactLibraryMenu
                                sort={sort}
                                filters={filters}
                                kindCounts={kindCounts}
                                onSortChange={changeSort}
                                onFiltersChange={setFilters}
                            />
                            {viewReady ? (
                                <IconButton
                                    icon={view === 'grid' ? MenuIcon : GridIcon}
                                    label={view === 'grid' ? t`List view` : t`Grid view`}
                                    className="text-main"
                                    onClick={() => changeView(view === 'grid' ? 'list' : 'grid')}
                                />
                            ) : (
                                <>
                                    <IconButton
                                        icon={MenuIcon}
                                        label={t`List view`}
                                        className="text-main"
                                        data-artifact-toggle="grid"
                                        onClick={() => changeView('list')}
                                    />
                                    <IconButton
                                        icon={GridIcon}
                                        label={t`Grid view`}
                                        className="text-main"
                                        data-artifact-toggle="list"
                                        onClick={() => changeView('grid')}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <section aria-label={t`Files`} className="flex min-h-0 flex-1 flex-col pt-6">
                    <div
                        ref={filesRef}
                        className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-6 md:px-8 md:pb-10"
                    >
                        <div className="flex flex-col gap-4">
                            {!showLibrary && uploads.length > 0 ? (
                                <ul className={libraryClassName} aria-label={t`Uploads`}>
                                    {renderUploads(uploads)}
                                </ul>
                            ) : null}
                            {renderBody()}
                        </div>
                    </div>
                </section>
            </div>
            {isDragging ? <ArtifactDropOverlay /> : null}

            <Modal
                open={dialog.open}
                onClose={closeDialog}
                title={<Trans>Delete file?</Trans>}
                enableClose
                className="w-[320px] max-w-[clamp(386px,90vw,95vw)] bg-bgModal md:w-[400px]"
                panelClassName="contents"
            >
                <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
                    <p className="break-words text-medium text-main">
                        <Trans>
                            “{pendingDialog?.artifact.title}” will be removed from your library. Chats it was already
                            sent to keep their copy.
                        </Trans>
                    </p>
                    <div className="flex flex-col-reverse gap-4 md:flex-row md:gap-3">
                        <ActionButton variant="secondary" onClick={closeDialog}>
                            <Trans>Cancel</Trans>
                        </ActionButton>
                        <ActionButton variant="danger" onClick={confirmDelete}>
                            <Trans>Delete</Trans>
                        </ActionButton>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
