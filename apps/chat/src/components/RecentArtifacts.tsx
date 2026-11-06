'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useLayoutEffect, useState } from 'react';

import { ArtifactKindIcon } from '#/components/ArtifactItem.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { type Artifact, listArtifacts, presentArtifact } from '#/lib/artifacts.js';
import { requestHostOpenFilePreview } from '#/lib/iframeBridge.js';
import { formatArtifactCardDate, RECENT_ARTIFACT_COUNT, recentAgentArtifacts } from '#/lib/recentArtifacts.js';

const COLLAPSED_STORAGE_KEY = 'firefly-chat:recent-artifacts-collapsed';
/** Files the blank chat should stop suggesting. The library still has them. */
const DISMISSED_STORAGE_KEY = 'firefly-chat:recent-artifacts-dismissed';
const MAX_DISMISSED_ARTIFACTS = 200;

function readCollapsed(): boolean {
    try {
        return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

function writeCollapsed(collapsed: boolean) {
    try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
        // Storage blocked: the choice lasts for this visit only.
    }
}

function readDismissed(): Set<string> {
    try {
        const raw = window.localStorage.getItem(DISMISSED_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return new Set();
        return new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0));
    } catch {
        return new Set();
    }
}

function writeDismissed(ids: Iterable<string>) {
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
        if (seen.has(id)) continue;
        seen.add(id);
        unique.push(id);
        if (unique.length >= MAX_DISMISSED_ARTIFACTS) break;
    }

    try {
        window.localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(unique));
    } catch {
        // Storage blocked: the choice lasts for this visit only.
    }
}

interface RecentArtifactsProps {
    embedded: boolean;
    onViewAll: () => void;
    /** Attaches the file to the composer already on screen. */
    onAsk: (artifact: Artifact) => void | Promise<void>;
    /** `null` while the list is loading, then whether any file is still being suggested. */
    onHasItems?: (hasItems: boolean | null) => void;
    className?: string;
}

/**
 * Agent-made files under a blank chat. Uploads never appear here; View all
 * opens the library, which still has them. Hiding a card only stops the
 * suggestion — the file stays in the library. Hiding the last one removes
 * this section so the starter prompts can take its place.
 */
export const RecentArtifacts = memo(function RecentArtifacts({
    embedded,
    onViewAll,
    onAsk,
    onHasItems,
    className,
}: RecentArtifactsProps) {
    const { t, i18n } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [collapsed, setCollapsed] = useState(false);
    const [dismissedIds, setDismissedIds] = useState<ReadonlySet<string>>(() => new Set());
    const [items, setItems] = useState<readonly Artifact[] | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const visibleItems = items?.filter((artifact) => !dismissedIds.has(artifact.artifactId));

    useLayoutEffect(() => {
        setCollapsed(readCollapsed());
        setDismissedIds(readDismissed());
    }, []);

    useEffect(() => {
        let cancelled = false;
        onHasItems?.(null);
        listArtifacts({ sources: ['agent'], limit: RECENT_ARTIFACT_COUNT })
            .then(({ artifacts }) => {
                if (cancelled) return;
                setItems(recentAgentArtifacts(artifacts));
            })
            .catch(() => {
                if (cancelled) return;
                setItems([]);
            });
        return () => {
            cancelled = true;
        };
    }, [onHasItems]);

    useEffect(() => {
        if (!items) return;
        onHasItems?.(items.some((artifact) => !dismissedIds.has(artifact.artifactId)));
    }, [dismissedIds, items, onHasItems]);

    useEffect(() => {
        if (dismissedIds.size === 0) return;
        writeDismissed(dismissedIds);
    }, [dismissedIds]);

    const toggle = () => {
        setCollapsed((current) => {
            const next = !current;
            writeCollapsed(next);
            return next;
        });
    };

    const handleDismiss = useCallback((artifactId: string) => {
        setDismissedIds((current) => {
            if (current.has(artifactId)) return current;
            // Newest first, so the stored cap drops the oldest ids.
            return new Set([artifactId, ...current]);
        });
    }, []);

    const handleOpen = useCallback(
        (artifact: Artifact) => {
            if (busyId) return;
            setBusyId(artifact.artifactId);
            void presentArtifact(artifact, { embedded, preview: requestHostOpenFilePreview })
                .catch(() => enqueueSnackbar(t`Could not open that file. Try again.`, { variant: 'error' }))
                .finally(() => setBusyId((current) => (current === artifact.artifactId ? null : current)));
        },
        [busyId, embedded, enqueueSnackbar, t],
    );

    if (!visibleItems?.length) return null;

    return (
        <section className={cn('flex w-full min-w-0 flex-col gap-2', className)}>
            <div className="flex h-7 items-center justify-between gap-3">
                <button
                    type="button"
                    className="flex min-w-0 items-center gap-1 text-sm text-second hover:text-main"
                    aria-expanded={!collapsed}
                    onClick={toggle}
                >
                    <span className="truncate">
                        <Trans>Recent artifacts</Trans>
                    </span>
                    {collapsed ? <ChevronRightIcon className="size-4 shrink-0" /> : null}
                </button>
                {collapsed ? null : (
                    <button type="button" className="shrink-0 text-sm text-second hover:text-main" onClick={onViewAll}>
                        <Trans>View all</Trans>
                    </button>
                )}
            </div>
            {collapsed ? null : (
                <ul className="grid grid-cols-3 gap-2 sm:gap-3">
                    {visibleItems.map((artifact) => (
                        <RecentArtifactCard
                            key={artifact.artifactId}
                            artifact={artifact}
                            date={formatArtifactCardDate(artifact.updatedAt, { locale: i18n.locale })}
                            busy={busyId === artifact.artifactId}
                            onOpen={handleOpen}
                            onAsk={onAsk}
                            onDismiss={handleDismiss}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
});

interface RecentArtifactCardProps {
    artifact: Artifact;
    date: string;
    busy: boolean;
    onOpen: (artifact: Artifact) => void;
    onAsk: (artifact: Artifact) => void | Promise<void>;
    onDismiss: (artifactId: string) => void;
}

const cardActionClassName =
    'border border-line bg-primaryBottom text-second hover:text-main focus-visible:pointer-events-auto';

const RecentArtifactCard = memo(function RecentArtifactCard({
    artifact,
    date,
    busy,
    onOpen,
    onAsk,
    onDismiss,
}: RecentArtifactCardProps) {
    const { t } = useLingui();
    const thumbnail = artifact.thumbnail ?? null;
    const [thumbnailFailed, setThumbnailFailed] = useState(false);
    const [asking, setAsking] = useState(false);

    const handleAsk = () => {
        if (asking) return;
        setAsking(true);
        void Promise.resolve(onAsk(artifact)).finally(() => setAsking(false));
    };

    return (
        <li className="group relative min-w-0">
            <button
                type="button"
                className="flex w-full flex-col rounded-2xl border border-line bg-primaryBottom p-1.5 text-left transition hover:shadow-popover active:scale-[0.98]"
                aria-label={t`Open ${artifact.title}`}
                aria-busy={busy}
                onClick={() => onOpen(artifact)}
            >
                <span className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-lightBg">
                    {thumbnail && !thumbnailFailed ? (
                        // An inline data URL from the agent; next/image has nothing to optimize.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={thumbnail}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover"
                            onError={() => setThumbnailFailed(true)}
                        />
                    ) : (
                        <ArtifactKindIcon kind={artifact.kind} className="size-8 text-second" />
                    )}
                    {busy ? (
                        <span className="absolute inset-0 flex items-center justify-center bg-primaryBottom/60">
                            <LoadingIcon size="md" className="text-main" />
                        </span>
                    ) : null}
                </span>
                <span className="truncate px-1.5 pt-2 text-sm font-medium text-main">{artifact.title}</span>
                <span className="truncate px-1.5 pb-1 text-xs text-second">{date}</span>
            </button>
            <div
                className={cn(
                    'pointer-events-none absolute end-2 top-2 z-10 flex gap-1 opacity-0 transition-opacity',
                    'group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100',
                    '[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100',
                    asking ? 'pointer-events-auto opacity-100' : null,
                )}
            >
                <IconButton
                    icon={FireflyAiIcon}
                    label={t`Ask Firefly AI`}
                    size="sm"
                    shape="circle"
                    loading={asking}
                    className={cardActionClassName}
                    onClick={handleAsk}
                />
                <IconButton
                    icon={CloseIcon}
                    label={t`Don't show again`}
                    size="sm"
                    shape="circle"
                    className={cardActionClassName}
                    onClick={() => onDismiss(artifact.artifactId)}
                />
            </div>
        </li>
    );
});
