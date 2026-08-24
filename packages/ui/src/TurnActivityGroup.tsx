'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArrowsRightLeftIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    CheckCircleIcon,
    ChevronDoubleDownIcon,
    ChevronDoubleUpIcon,
    ChevronDownIcon,
    ChevronUpIcon,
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
import { Trans, useLingui } from '@lingui/react/macro';
import { createContext, memo, type ReactNode, useContext, useEffect, useRef, useState } from 'react';

import css from '#/ToolCallCard.module.css';
import { Tooltip } from '#/Tooltip.js';
import {
    type ActivityGroup,
    type ActivityKind,
    countSocialNetworks,
    countToolCalls,
    formatVisibleDuration,
    isSingleToolGroup,
    type ThinkEffort,
} from '#/turnTimeline.js';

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
    networkCount,
    etherscanCount,
}: {
    kind: ActivityKind | 'worked';
    running: boolean;
    count: number;
    fileCount: number;
    thinkEffort: ThinkEffort | null;
    networkCount: number;
    etherscanCount: number;
}) {
    if (kind === 'worked') return running ? <Trans>Working…</Trans> : <Trans>Worked</Trans>;
    if (kind === 'think') {
        if (running) return <Trans>Thinking…</Trans>;
        if (thinkEffort === 'brief') return <Trans>Thought briefly</Trans>;
        if (thinkEffort === 'high') return <Trans>High effort</Trans>;
        return <Trans>Thought</Trans>;
    }
    if (kind === 'explore') {
        if (running) {
            return count === 1 ? <Trans>Exploring 1 source</Trans> : <Trans>Exploring {count} sources</Trans>;
        }
        return count === 1 ? <Trans>Explored 1 source</Trans> : <Trans>Explored {count} sources</Trans>;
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
    if (kind === 'preview') {
        if (running) {
            return count === 1 ? <Trans>Opening 1 site preview</Trans> : <Trans>Opening {count} site previews</Trans>;
        }
        return count === 1 ? <Trans>Opened 1 site preview</Trans> : <Trans>Opened {count} site previews</Trans>;
    }
    if (kind === 'skill') {
        if (running) {
            return count === 1 ? <Trans>Loading 1 skill</Trans> : <Trans>Loading {count} skills</Trans>;
        }
        return count === 1 ? <Trans>Loaded 1 skill</Trans> : <Trans>Loaded {count} skills</Trans>;
    }
    if (kind === 'todo') {
        if (running) {
            return count === 1 ? <Trans>Updating todos</Trans> : <Trans>Updating todos {count} times</Trans>;
        }
        return count === 1 ? <Trans>Updated todos</Trans> : <Trans>Updated todos {count} times</Trans>;
    }
    if (kind === 'market') {
        if (running) {
            return count === 1 ? <Trans>Checking 1 market</Trans> : <Trans>Checking {count} markets</Trans>;
        }
        return count === 1 ? <Trans>Checked 1 market</Trans> : <Trans>Checked {count} markets</Trans>;
    }
    if (kind === 'chain') {
        if (etherscanCount === count && etherscanCount > 0) {
            if (running) {
                return etherscanCount === 1 ? (
                    <Trans>Making 1 Etherscan request</Trans>
                ) : (
                    <Trans>Making {etherscanCount} Etherscan requests</Trans>
                );
            }
            return etherscanCount === 1 ? (
                <Trans>Made 1 Etherscan request</Trans>
            ) : (
                <Trans>Made {etherscanCount} Etherscan requests</Trans>
            );
        }
        if (running) {
            return count === 1 ? (
                <Trans>Making 1 on-chain lookup</Trans>
            ) : (
                <Trans>Making {count} on-chain lookups</Trans>
            );
        }
        return count === 1 ? <Trans>Made 1 on-chain lookup</Trans> : <Trans>Made {count} on-chain lookups</Trans>;
    }
    if (kind === 'trade') {
        if (running) {
            return count === 1 ? <Trans>Making 1 trade lookup</Trans> : <Trans>Making {count} trade lookups</Trans>;
        }
        return count === 1 ? <Trans>Made 1 trade lookup</Trans> : <Trans>Made {count} trade lookups</Trans>;
    }
    if (kind === 'social') {
        const networks = networkCount > 0 ? networkCount : count;
        if (running) {
            return networks === 1 ? (
                <Trans>Querying 1 social network</Trans>
            ) : (
                <Trans>Querying {networks} social networks</Trans>
            );
        }
        return networks === 1 ? (
            <Trans>Queried 1 social network</Trans>
        ) : (
            <Trans>Queried {networks} social networks</Trans>
        );
    }
    if (kind === 'wallet') {
        if (running) {
            return count === 1 ? <Trans>Making 1 wallet lookup</Trans> : <Trans>Making {count} wallet lookups</Trans>;
        }
        return count === 1 ? <Trans>Made 1 wallet lookup</Trans> : <Trans>Made {count} wallet lookups</Trans>;
    }
    if (running) {
        return count === 1 ? <Trans>Using 1 tool</Trans> : <Trans>Using {count} tools</Trans>;
    }
    return count === 1 ? <Trans>Used 1 tool</Trans> : <Trans>Used {count} tools</Trans>;
}

interface NestedExpandCommand {
    readonly value: boolean;
    readonly generation: number;
}

const NestedExpandContext = createContext<NestedExpandCommand | null>(null);

const ActivityExpandAllButton = memo(function ActivityExpandAllButton({
    expanded,
    onClick,
}: {
    expanded: boolean;
    onClick: () => void;
}) {
    const { t } = useLingui();
    const label = expanded ? t`Collapse all` : t`Expand all`;
    return (
        <Tooltip content={label} placement="top">
            <button
                type="button"
                aria-label={label}
                aria-expanded={expanded}
                className="text-second hover:bg-lightBg hover:text-main pointer-events-none flex size-5 shrink-0 items-center justify-center rounded opacity-0 transition-opacity group-hover/activity:pointer-events-auto group-hover/activity:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
                onClick={onClick}
            >
                {expanded ? (
                    <ChevronDoubleUpIcon width={14} height={14} />
                ) : (
                    <ChevronDoubleDownIcon width={14} height={14} />
                )}
            </button>
        </Tooltip>
    );
});

function MetaBits({ durationMs, running }: { durationMs: number | undefined; running: boolean }) {
    const duration = formatVisibleDuration(durationMs);
    if (!duration) return null;
    if (running) {
        return (
            <>
                <span className="bg-second mx-2 size-0.5 shrink-0 rounded-full" aria-hidden />
                <span className="text-second shrink-0 text-xs">{duration}</span>
            </>
        );
    }
    return <span className="text-third ml-1.5 shrink-0 text-xs">{duration}</span>;
}

interface TurnActivityRowProps {
    kind: ActivityKind | 'worked';
    running: boolean;
    count: number;
    fileCount: number;
    thinkEffort: ThinkEffort | null;
    durationMs: number | undefined;
    startMs: number | undefined;
    trailing?: ReactNode;
    /** Distinct social networks in this group; used by the social label. */
    networkCount?: number;
    /** `etherscan_request` calls in this group; used by the chain label. */
    etherscanCount?: number;
    /** Open the nested tool list on mount. Todo groups default to expanded. */
    defaultExpanded?: boolean;
    /** After this row is expanded, a hover-only control that expands or collapses nested activity rows. */
    expandAll?: boolean;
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
    trailing,
    networkCount = 0,
    etherscanCount = 0,
    defaultExpanded = false,
    expandAll = false,
    children,
}: TurnActivityRowProps) {
    const nestedExpand = useContext(NestedExpandContext);
    const [expanded, setExpanded] = useState(defaultExpanded);
    const [seenGeneration, setSeenGeneration] = useState(0);
    const [nestedCommand, setNestedCommand] = useState<NestedExpandCommand>({ value: false, generation: 0 });
    const [fallbackStartMs] = useState(() => Date.now());
    const effectiveStartMs = startMs ?? (running ? fallbackStartMs : undefined);
    const displayedDurationMs = useDisplayedDurationMs(effectiveStartMs, durationMs, running);
    const frozenDurationRef = useRef(displayedDurationMs);
    if (displayedDurationMs !== undefined) frozenDurationRef.current = displayedDurationMs;
    const durationToShow = displayedDurationMs ?? frozenDurationRef.current;
    const expandable = Boolean(children);
    if (nestedExpand && nestedExpand.generation !== seenGeneration) {
        setSeenGeneration(nestedExpand.generation);
        setExpanded(nestedExpand.value);
    }
    const allExpanded = kind === 'worked' ? expanded && nestedCommand.generation > 0 && nestedCommand.value : expanded;

    // Worked is the closed tool window; keep an 8px gap between items.
    const body =
        expanded && expandable ? (
            <div className={classNames('flex flex-col', { 'gap-2': kind === 'worked' })}>{children}</div>
        ) : null;

    const showExpandAll = expandAll && expandable && expanded;

    return (
        <div className="flex flex-col" data-state={running ? 'running' : undefined}>
            <div
                className={classNames('flex h-6 w-full items-center gap-2', {
                    'group/activity': showExpandAll,
                })}
            >
                <div className="flex min-w-0 flex-1 items-center gap-1">
                    <button
                        type="button"
                        className={classNames('group flex h-6 min-w-0 items-center text-left', {
                            'cursor-default': !expandable,
                        })}
                        onClick={() => expandable && setExpanded((current) => !current)}
                    >
                        <span
                            className={classNames(
                                'flex max-w-full min-w-0 items-center',
                                running ? css.pulse : undefined,
                            )}
                        >
                            <span
                                className="text-second relative flex size-3.5 shrink-0 items-center justify-center"
                                aria-hidden
                            >
                                <span
                                    className={classNames(
                                        'inline-flex transition-opacity',
                                        expandable
                                            ? expanded
                                                ? 'opacity-0'
                                                : 'opacity-100 group-hover:opacity-0'
                                            : '',
                                    )}
                                >
                                    {ACTIVITY_ICONS[kind]}
                                </span>
                                {expandable ? (
                                    expanded ? (
                                        <ChevronUpIcon
                                            width={14}
                                            height={14}
                                            className="text-second absolute inset-0 m-auto"
                                        />
                                    ) : (
                                        <ChevronDownIcon
                                            width={14}
                                            height={14}
                                            className="text-second absolute inset-0 m-auto opacity-0 transition-opacity group-hover:opacity-100"
                                        />
                                    )
                                ) : null}
                            </span>
                            <span className="text-second ml-1.5 shrink-0 text-xs">
                                <ActivityLabel
                                    kind={kind}
                                    running={running}
                                    count={count}
                                    fileCount={fileCount}
                                    thinkEffort={thinkEffort}
                                    networkCount={networkCount}
                                    etherscanCount={etherscanCount}
                                />
                            </span>
                            <MetaBits durationMs={durationToShow} running={running} />
                        </span>
                    </button>
                    {showExpandAll ? (
                        <ActivityExpandAllButton
                            expanded={allExpanded}
                            onClick={() => {
                                const next = !allExpanded;
                                setExpanded(next);
                                setNestedCommand({ value: next, generation: nestedCommand.generation + 1 });
                            }}
                        />
                    ) : null}
                </div>
                {trailing}
            </div>
            {expandAll ? (
                <NestedExpandContext.Provider value={nestedCommand}>{body}</NestedExpandContext.Provider>
            ) : (
                body
            )}
        </div>
    );
});

function groupLabelCounts(group: ActivityGroup) {
    return {
        networkCount: group.kind === 'social' ? countSocialNetworks(group.parts) : 0,
        etherscanCount: group.kind === 'chain' ? countToolCalls(group.parts, 'etherscan_request') : 0,
    };
}

export const TurnActivityGroupRow = memo(function TurnActivityGroupRow({
    group,
    trailing,
    defaultExpanded,
    expandAll,
    children,
}: {
    group: ActivityGroup;
    trailing?: ReactNode;
    defaultExpanded?: boolean;
    expandAll?: boolean;
    children?: ReactNode;
}) {
    const { networkCount, etherscanCount } = groupLabelCounts(group);
    if (isSingleToolGroup(group)) return children ?? null;
    return (
        <TurnActivityRow
            kind={group.kind}
            running={group.running}
            count={group.count}
            fileCount={group.fileCount}
            thinkEffort={group.thinkEffort}
            durationMs={group.durationMs}
            startMs={group.startMs}
            trailing={trailing}
            networkCount={networkCount}
            etherscanCount={etherscanCount}
            defaultExpanded={defaultExpanded ?? group.kind === 'todo'}
            expandAll={expandAll}
        >
            {children}
        </TurnActivityRow>
    );
});
