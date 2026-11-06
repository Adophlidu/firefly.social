'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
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

interface RecentArtifactsProps {
    embedded: boolean;
    onViewAll: () => void;
    /** `null` while the list is loading, then whether any agent files came back. */
    onHasItems?: (hasItems: boolean | null) => void;
    className?: string;
}

/**
 * Agent-made files under a blank chat. Uploads never appear here; View all
 * opens the library, which still has them.
 */
export const RecentArtifacts = memo(function RecentArtifacts({
    embedded,
    onViewAll,
    onHasItems,
    className,
}: RecentArtifactsProps) {
    const { t, i18n } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [collapsed, setCollapsed] = useState(false);
    const [items, setItems] = useState<readonly Artifact[] | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    useLayoutEffect(() => {
        setCollapsed(readCollapsed());
    }, []);

    useEffect(() => {
        let cancelled = false;
        onHasItems?.(null);
        listArtifacts({ sources: ['agent'], limit: RECENT_ARTIFACT_COUNT })
            .then(({ artifacts }) => {
                if (cancelled) return;
                const next = recentAgentArtifacts(artifacts);
                setItems(next);
                onHasItems?.(next.length > 0);
            })
            .catch(() => {
                if (cancelled) return;
                setItems([]);
                onHasItems?.(false);
            });
        return () => {
            cancelled = true;
        };
    }, [onHasItems]);

    const toggle = () => {
        setCollapsed((current) => {
            const next = !current;
            writeCollapsed(next);
            return next;
        });
    };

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

    if (!items?.length) return null;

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
                    {items.map((artifact) => (
                        <RecentArtifactCard
                            key={artifact.artifactId}
                            artifact={artifact}
                            date={formatArtifactCardDate(artifact.updatedAt, { locale: i18n.locale })}
                            busy={busyId === artifact.artifactId}
                            onOpen={handleOpen}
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
}

const RecentArtifactCard = memo(function RecentArtifactCard({ artifact, date, busy, onOpen }: RecentArtifactCardProps) {
    const { t } = useLingui();
    const thumbnail = artifact.thumbnail ?? null;
    const [thumbnailFailed, setThumbnailFailed] = useState(false);

    return (
        <li className="min-w-0">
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
        </li>
    );
});
