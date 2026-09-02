'use client';

import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import type { ActivityGroup, ActivityKind, ThinkEffort } from '@dimensiondev/ui/turnTimeline';
import { memo } from 'react';

import {
    catalogCompletedTodoPart,
    catalogPart,
    catalogScenario,
    isFileUpdate,
    isGitStatusBash,
    isPnpmTestBash,
} from '#/components/catalog/product/chat/chatCatalogFixtures.js';

function noopRespond() {
    return;
}

const SEARCH = catalogPart('catalog-group-search', 'web_search', 'success');
const SEARCH_B = catalogPart('catalog-group-search-b', 'web_search', 'success');
const QUOTE = catalogPart('catalog-group-quote', 'crypto_quotes_latest', 'success');
const SEARCH_RUNNING = catalogPart('catalog-group-search-running', 'web_search', 'running');
const SEARCH_B_RUNNING = catalogPart('catalog-group-search-b-running', 'web_search', 'running');
const QUOTE_RUNNING = catalogPart('catalog-group-quote-running', 'crypto_quotes_latest', 'running');
const FILE = catalogPart('catalog-group-write', 'write_file', 'success', { match: isFileUpdate });
const BASH = catalogPart('catalog-group-bash', 'bash', 'success', { match: isGitStatusBash });
const BASH_TEST = catalogPart('catalog-group-bash-test', 'bash', 'success', { match: isPnpmTestBash });
const TODO = catalogPart('catalog-group-todo', 'todo', 'success');
const TODO_COMPLETE = catalogCompletedTodoPart('catalog-group-todo-complete');
const FILE_PREVIOUS = catalogScenario('write_file', isFileUpdate).previousFileContent;

function subgroupCards(group: ActivityGroup, streaming: boolean) {
    return (
        <TurnActivityGroupRow group={group} defaultExpanded>
            {group.parts.map(({ part }) =>
                part.type === 'dynamic-tool' ? (
                    <ToolCallCard
                        key={part.toolCallId}
                        part={part}
                        interactive={streaming}
                        isStreaming={streaming}
                        onRespond={noopRespond}
                    />
                ) : null,
            )}
        </TurnActivityGroupRow>
    );
}

const EXPLORE_SETTLED: ActivityGroup = {
    kind: 'explore',
    parts: [
        { index: 0, part: SEARCH },
        { index: 1, part: QUOTE },
    ],
    running: false,
    settled: true,
    count: 2,
    fileCount: 0,
    thinkEffort: null,
    durationMs: 8_400,
    startMs: undefined,
};

const EXPLORE_RUNNING: ActivityGroup = {
    ...EXPLORE_SETTLED,
    parts: [
        { index: 0, part: SEARCH_RUNNING },
        { index: 1, part: QUOTE_RUNNING },
    ],
    running: true,
    settled: false,
    count: 2,
    durationMs: undefined,
    startMs: undefined,
};

const SUBGROUP_SETTLED: ActivityGroup = {
    kind: 'explore',
    parts: [
        { index: 0, part: SEARCH },
        { index: 1, part: SEARCH_B },
    ],
    running: false,
    settled: true,
    count: 2,
    fileCount: 0,
    thinkEffort: null,
    durationMs: 8_400,
    startMs: undefined,
};

const SUBGROUP_RUNNING: ActivityGroup = {
    ...SUBGROUP_SETTLED,
    parts: [
        { index: 0, part: SEARCH },
        { index: 1, part: SEARCH_B_RUNNING },
    ],
    running: true,
    settled: false,
    durationMs: undefined,
};

export const TurnActivityWorkedDemo = memo(function TurnActivityWorkedDemo() {
    return (
        <div className="w-full">
            <TurnActivityRow
                kind="worked"
                running={false}
                count={3}
                fileCount={1}
                thinkEffort={null}
                durationMs={12_400}
                startMs={undefined}
                defaultExpanded
            >
                {subgroupCards(SUBGROUP_SETTLED, false)}
                <ToolCallCard
                    part={FILE}
                    interactive={false}
                    isStreaming={false}
                    previousFileContent={FILE_PREVIOUS}
                    onRespond={noopRespond}
                />
            </TurnActivityRow>
        </div>
    );
});

export const TurnActivitySubgroupRunningDemo = memo(function TurnActivitySubgroupRunningDemo() {
    return <div className="w-full">{subgroupCards(SUBGROUP_RUNNING, true)}</div>;
});

export const TurnActivitySubgroupSettledDemo = memo(function TurnActivitySubgroupSettledDemo() {
    return <div className="w-full">{subgroupCards(SUBGROUP_SETTLED, false)}</div>;
});

export const TurnActivityExploreRunningDemo = memo(function TurnActivityExploreRunningDemo() {
    return (
        <div className="w-full">
            <TurnActivityGroupRow group={EXPLORE_RUNNING} defaultExpanded>
                <ToolCallCard part={SEARCH_RUNNING} interactive isStreaming onRespond={noopRespond} />
                <ToolCallCard part={QUOTE_RUNNING} interactive isStreaming onRespond={noopRespond} />
            </TurnActivityGroupRow>
        </div>
    );
});

export const TurnActivityExploreSettledDemo = memo(function TurnActivityExploreSettledDemo() {
    return (
        <div className="w-full">
            <TurnActivityGroupRow group={EXPLORE_SETTLED} defaultExpanded>
                <ToolCallCard part={SEARCH} interactive={false} isStreaming={false} onRespond={noopRespond} />
                <ToolCallCard part={QUOTE} interactive={false} isStreaming={false} onRespond={noopRespond} />
            </TurnActivityGroupRow>
        </div>
    );
});

export const TurnActivityRunDemo = memo(function TurnActivityRunDemo() {
    return (
        <div className="w-full">
            <ToolCallCard part={BASH} interactive={false} isStreaming={false} onRespond={noopRespond} />
            <ToolCallCard part={BASH_TEST} interactive={false} isStreaming={false} onRespond={noopRespond} />
        </div>
    );
});

export const TurnActivityTodoDemo = memo(function TurnActivityTodoDemo() {
    return (
        <div className="w-full">
            <ToolCallCard part={TODO} interactive={false} isStreaming={false} onRespond={noopRespond} />
        </div>
    );
});

export const TurnActivityTodoCompleteDemo = memo(function TurnActivityTodoCompleteDemo() {
    return (
        <div className="w-full">
            <ToolCallCard part={TODO_COMPLETE} interactive={false} isStreaming={false} onRespond={noopRespond} />
        </div>
    );
});

const LABEL_ROWS: ReadonlyArray<{
    kind: ActivityKind;
    count: number;
    fileCount: number;
    thinkEffort: ThinkEffort | null;
    durationMs: number;
    networkCount?: number;
    etherscanCount?: number;
}> = [
    { kind: 'think', count: 1, fileCount: 0, thinkEffort: 'high', durationMs: 3_200 },
    { kind: 'preview', count: 1, fileCount: 0, thinkEffort: null, durationMs: 6_100 },
    { kind: 'market', count: 2, fileCount: 0, thinkEffort: null, durationMs: 4_800 },
    { kind: 'chain', count: 2, fileCount: 0, thinkEffort: null, durationMs: 5_400, etherscanCount: 2 },
    { kind: 'trade', count: 1, fileCount: 0, thinkEffort: null, durationMs: 2_200 },
    { kind: 'social', count: 3, fileCount: 0, thinkEffort: null, durationMs: 3_900, networkCount: 2 },
    { kind: 'wallet', count: 1, fileCount: 0, thinkEffort: null, durationMs: 1_600 },
    { kind: 'skill', count: 1, fileCount: 0, thinkEffort: null, durationMs: 420 },
];

export const TurnActivityLabelsDemo = memo(function TurnActivityLabelsDemo() {
    return (
        <div className="flex w-full flex-col">
            {LABEL_ROWS.map((row) => (
                <TurnActivityRow
                    key={row.kind}
                    kind={row.kind}
                    running={false}
                    count={row.count}
                    fileCount={row.fileCount}
                    thinkEffort={row.thinkEffort}
                    durationMs={row.durationMs}
                    startMs={undefined}
                    networkCount={row.networkCount}
                    etherscanCount={row.etherscanCount}
                />
            ))}
        </div>
    );
});
