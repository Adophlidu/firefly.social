'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArrowsRightLeftIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    CheckCircleIcon,
    ChevronDownIcon,
    CircleStackIcon,
    ClipboardDocumentListIcon,
    CommandLineIcon,
    CubeTransparentIcon,
    LightBulbIcon,
    MagnifyingGlassIcon,
    PencilSquareIcon,
    PuzzlePieceIcon,
    SparklesIcon,
    UserIcon,
} from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

import css from '#/components/ToolCallCard.module.css';
import { type ActivityGroup, type ActivityKind, formatDuration, type ThinkEffort } from '#/lib/turnTimeline.js';

const ACTIVITY_ICONS: Record<ActivityKind | 'worked', ReactNode> = {
    think: <LightBulbIcon width={14} height={14} />,
    explore: <MagnifyingGlassIcon width={14} height={14} />,
    edit: <PencilSquareIcon width={14} height={14} />,
    run: <CommandLineIcon width={14} height={14} />,
    preview: <CubeTransparentIcon width={14} height={14} />,
    market: <ArrowTrendingUpIcon width={14} height={14} />,
    chain: <CircleStackIcon width={14} height={14} />,
    trade: <ArrowsRightLeftIcon width={14} height={14} />,
    social: <UserIcon width={14} height={14} />,
    wallet: <BanknotesIcon width={14} height={14} />,
    skill: <PuzzlePieceIcon width={14} height={14} />,
    todo: <ClipboardDocumentListIcon width={14} height={14} />,
    other: <SparklesIcon width={14} height={14} />,
    worked: <CheckCircleIcon width={14} height={14} />,
};

function useDisplayedDurationMs(
    startMs: number | undefined,
    durationMs: number | undefined,
    running: boolean,
): number | undefined {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!running || startMs === undefined) return;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [running, startMs]);

    if (running && startMs !== undefined) return Math.max(0, now - startMs);
    return durationMs;
}

function ActivityLabel({
    kind,
    running,
    count,
    fileCount,
    thinkEffort,
}: {
    kind: ActivityKind | 'worked';
    running: boolean;
    count: number;
    fileCount: number;
    thinkEffort: ThinkEffort | null;
}) {
    if (kind === 'worked') return running ? <Trans>Working…</Trans> : <Trans>Worked</Trans>;
    if (kind === 'think') {
        if (running) return <Trans>Thinking…</Trans>;
        if (thinkEffort === 'brief') return <Trans>Thought briefly</Trans>;
        if (thinkEffort === 'high') return <Trans>High effort</Trans>;
        return <Trans>Thought</Trans>;
    }
    if (kind === 'explore') {
        return running ? <Trans>Exploring</Trans> : <Trans>Explored</Trans>;
    }
    if (kind === 'edit') {
        const files = fileCount > 0 ? fileCount : count;
        if (running) {
            return files === 1 ? <Trans>Editing 1 file</Trans> : <Trans>Editing {files} files</Trans>;
        }
        return files === 1 ? <Trans>Edit 1 file</Trans> : <Trans>Edit {files} files</Trans>;
    }
    if (kind === 'run') {
        if (running) return count === 1 ? <Trans>Running command</Trans> : <Trans>Running {count} commands</Trans>;
        return count === 1 ? <Trans>Ran command</Trans> : <Trans>Ran {count} commands</Trans>;
    }
    if (kind === 'preview') return running ? <Trans>Opening preview</Trans> : <Trans>Preview</Trans>;
    if (kind === 'skill') return running ? <Trans>Loading skill</Trans> : <Trans>Loaded skill</Trans>;
    if (kind === 'todo') return running ? <Trans>Updating todos</Trans> : <Trans>Updated todos</Trans>;
    if (kind === 'market') return running ? <Trans>Checking markets</Trans> : <Trans>Market data</Trans>;
    if (kind === 'chain') return running ? <Trans>Reading chain</Trans> : <Trans>On-chain</Trans>;
    if (kind === 'trade') return running ? <Trans>Trading</Trans> : <Trans>Trade</Trans>;
    if (kind === 'social') return running ? <Trans>Checking social</Trans> : <Trans>Social</Trans>;
    if (kind === 'wallet') return running ? <Trans>Checking wallet</Trans> : <Trans>Wallet</Trans>;
    return running ? <Trans>Using tools</Trans> : <Trans>Used tools</Trans>;
}

function MetaBits({ durationMs, extra }: { durationMs: number | undefined; extra?: ReactNode }) {
    const duration = durationMs !== undefined ? formatDuration(durationMs) : null;
    if (!duration && !extra) return null;
    return (
        <>
            {duration ? (
                <>
                    <span className="mx-2 size-0.5 shrink-0 rounded-full bg-second" aria-hidden />
                    <span className="shrink-0 text-xs text-second">{duration}</span>
                </>
            ) : null}
            {extra ? (
                <>
                    <span className="mx-2 size-0.5 shrink-0 rounded-full bg-second" aria-hidden />
                    <span className="min-w-0 truncate whitespace-nowrap text-xs text-second">{extra}</span>
                </>
            ) : null}
        </>
    );
}

interface TurnActivityRowProps {
    kind: ActivityKind | 'worked';
    running: boolean;
    count: number;
    fileCount: number;
    thinkEffort: ThinkEffort | null;
    durationMs: number | undefined;
    startMs: number | undefined;
    extra?: ReactNode;
    trailing?: ReactNode;
    /** Open the nested tool list on mount. Todo groups default to expanded. */
    defaultExpanded?: boolean;
    children?: ReactNode;
}

export const TurnActivityRow = memo(function TurnActivityRow({
    kind,
    running,
    count,
    fileCount,
    thinkEffort,
    durationMs,
    startMs,
    extra,
    trailing,
    defaultExpanded = false,
    children,
}: TurnActivityRowProps) {
    const [expanded, setExpanded] = useState(defaultExpanded);
    const [fallbackStartMs] = useState(() => Date.now());
    const effectiveStartMs = startMs ?? (running ? fallbackStartMs : undefined);
    const displayedDurationMs = useDisplayedDurationMs(effectiveStartMs, durationMs, running);
    const frozenDurationRef = useRef(displayedDurationMs);
    if (displayedDurationMs !== undefined) frozenDurationRef.current = displayedDurationMs;
    const durationToShow = displayedDurationMs ?? frozenDurationRef.current;
    const expandable = Boolean(children);

    return (
        <div className="flex flex-col" data-state={running ? 'running' : undefined}>
            <div className="flex h-6 w-full items-center gap-2">
                <button
                    type="button"
                    className={classNames('group flex h-6 min-w-0 flex-1 items-center text-left', {
                        'cursor-default': !expandable,
                    })}
                    onClick={() => expandable && setExpanded((current) => !current)}
                >
                    <span
                        className={classNames('flex min-w-0 max-w-full items-center', running ? css.pulse : undefined)}
                    >
                        <span
                            className="relative flex size-3.5 shrink-0 items-center justify-center text-second"
                            aria-hidden
                        >
                            <span
                                className={classNames(
                                    'inline-flex transition-opacity',
                                    expandable ? (expanded ? 'opacity-0' : 'opacity-100 group-hover:opacity-0') : '',
                                )}
                            >
                                {ACTIVITY_ICONS[kind]}
                            </span>
                            {expandable ? (
                                <ChevronDownIcon
                                    width={14}
                                    height={14}
                                    className={classNames(
                                        'absolute inset-0 m-auto text-second transition-opacity',
                                        expanded ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                                    )}
                                />
                            ) : null}
                        </span>
                        <span className="ml-1.5 shrink-0 text-xs text-second">
                            <ActivityLabel
                                kind={kind}
                                running={running}
                                count={count}
                                fileCount={fileCount}
                                thinkEffort={thinkEffort}
                            />
                        </span>
                        <MetaBits durationMs={durationToShow} extra={extra} />
                    </span>
                </button>
                {trailing}
            </div>
            {expanded && expandable ? <div className="ml-[21px] flex flex-col">{children}</div> : null}
        </div>
    );
});

export const TurnActivityGroupRow = memo(function TurnActivityGroupRow({
    group,
    extra,
    trailing,
    defaultExpanded,
    children,
}: {
    group: ActivityGroup;
    extra?: ReactNode;
    trailing?: ReactNode;
    defaultExpanded?: boolean;
    children?: ReactNode;
}) {
    const countExtra =
        extra ?? (group.kind !== 'edit' && group.kind !== 'think' && group.count > 1 ? String(group.count) : undefined);
    return (
        <TurnActivityRow
            kind={group.kind}
            running={group.running}
            count={group.count}
            fileCount={group.fileCount}
            thinkEffort={group.thinkEffort}
            durationMs={group.durationMs}
            startMs={group.startMs}
            extra={countExtra}
            trailing={trailing}
            defaultExpanded={defaultExpanded ?? group.kind === 'todo'}
        >
            {children}
        </TurnActivityRow>
    );
});

export function WorkedKindSummary({ groups }: { groups: readonly ActivityGroup[] }) {
    return (
        <>
            {groups.map((group, index) => (
                <span key={`${group.kind}:${index}`}>
                    {index > 0 ? <span className="text-second"> · </span> : null}
                    <ActivityLabel
                        kind={group.kind}
                        running={false}
                        count={group.count}
                        fileCount={group.fileCount}
                        thinkEffort={group.thinkEffort}
                    />
                </span>
            ))}
        </>
    );
}
