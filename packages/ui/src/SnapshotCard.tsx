'use client';

import type { SnapshotState } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import { ClickableArea } from '#/ClickableArea.js';
import { SnapshotStatus } from '#/SnapshotStatus.js';

export interface SnapshotCardProps {
    /** Renders `<SnapshotStatus>` next to the space row. Omit together with `statusSlot` for no pill. */
    status?: SnapshotState;
    /** Custom pill in place of `<SnapshotStatus>` — e.g. a "Not Found" fallback. Takes precedence over `status`. */
    statusSlot?: ReactNode;
    /** Proposal title. */
    title: ReactNode;
    /** Safari on Apple ignores the two-line `line-clamp` height — pass `IS_SAFARI && IS_APPLE`. */
    clampHeightFallback?: boolean;
    /** Space avatar + "space by author" + timestamp row. Omit on a fallback card. */
    spaceHeader?: ReactNode;
    /** Proposal excerpt, clamped to three lines with a "Show more" toggle — the app passes its Snapshot markdown renderer. */
    proposalBody: ReactNode;
    /** Pass `<SnapshotResults>`. Omit for a card without results. */
    results?: ReactNode;
    /** Hides `results` behind a "Show results" toggle — e.g. while an active proposal awaits the viewer's vote. */
    resultsCollapsed?: boolean;
    /** Vote choices + submit button, shown last. Omit for a read-only card. */
    votePanel?: ReactNode;
    className?: string;
}

function ToggleButton({
    expanded,
    onClick,
    children,
}: {
    expanded: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            className="text-highlight flex items-center gap-0.5 self-start text-sm font-medium leading-[18px] hover:opacity-80"
            onClick={onClick}
        >
            {children}
            <ChevronDownIcon
                width={14}
                height={14}
                className={cn('transition-transform', { 'rotate-180': expanded })}
            />
        </button>
    );
}

function ProposalExcerpt({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || expanded) return;
        const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [expanded]);

    return (
        <div className="flex flex-col gap-1">
            <div
                ref={ref}
                className={cn('text-secondary text-sm leading-[18px]', {
                    'max-h-[54px] overflow-hidden': !expanded,
                    '[mask-image:linear-gradient(to_bottom,black_50%,transparent)]': !expanded && overflowing,
                    'no-scrollbar max-h-[240px] overflow-auto': expanded,
                })}
            >
                {children}
            </div>
            {overflowing || expanded ? (
                <ToggleButton expanded={expanded} onClick={() => setExpanded((value) => !value)}>
                    {expanded ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                </ToggleButton>
            ) : null}
        </div>
    );
}

/**
 * Presentational shell for a Snapshot proposal card: a space row with the status
 * pill, a clamped title, a collapsible proposal excerpt, the results, and the
 * vote panel. apps/web wires the real proposal data, markdown, results, and the
 * wallet-backed vote panel in `components/Snapshot/SnapshotBody.tsx`, and the
 * not-found variant in `components/Snapshot/SnapshotFallbackContent.tsx`.
 */
export function SnapshotCard({
    status,
    statusSlot,
    title,
    clampHeightFallback = false,
    spaceHeader,
    proposalBody,
    results,
    resultsCollapsed = false,
    votePanel,
    className,
}: SnapshotCardProps) {
    const [showResults, setShowResults] = useState(false);
    const pill = statusSlot ?? (status ? <SnapshotStatus status={status} /> : null);

    return (
        <ClickableArea
            className={cn(
                'border-secondaryLine bg-bg text-main relative mt-[6px] flex flex-col gap-3 rounded-2xl border p-3 text-left',
                className,
            )}
        >
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">{spaceHeader}</div>
                    {pill}
                </div>
                <h3
                    className={cn('text-main line-clamp-2 text-left text-base font-bold leading-[22px]', {
                        'max-h-[44px]': clampHeightFallback,
                    })}
                >
                    {title}
                </h3>
                <ProposalExcerpt>{proposalBody}</ProposalExcerpt>
            </div>

            {results ? (
                <div className="border-secondaryLine flex flex-col gap-2 border-t pt-3">
                    {resultsCollapsed ? (
                        <ToggleButton expanded={showResults} onClick={() => setShowResults((value) => !value)}>
                            {showResults ? <Trans>Hide results</Trans> : <Trans>Show results</Trans>}
                        </ToggleButton>
                    ) : null}
                    {!resultsCollapsed || showResults ? results : null}
                </div>
            ) : null}

            {votePanel ? <div className="flex flex-col gap-2 empty:hidden">{votePanel}</div> : null}
        </ClickableArea>
    );
}
