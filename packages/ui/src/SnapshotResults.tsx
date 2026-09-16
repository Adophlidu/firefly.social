'use client';

import { SnapshotState } from '@dimensiondev/enums';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { TextOverflowTooltip } from '#/TextOverflowTooltip.js';

export interface SnapshotResultsProps {
    status: SnapshotState;
    choices: string[];
    scores: number[];
    symbol: string;
    scoreTotal: number;
    votes: number;
    /**
     * The voter list. Injected so this package stays free of the app's
     * data-fetching / virtualized list; see apps/web `Snapshot/SnapshotResults.tsx`.
     */
    votesList?: ReactNode;
}

/** @param value 0-1 */
function formatPercent(value: number) {
    if (value < 0.0001) return '< 0.01%';
    const percentage = (value * 100)
        .toFixed(2)
        .replace(/(\.\d*?)0+$/, '$1')
        .replace(/\.$/, '');
    return `${percentage}%`;
}

function formatBarWidth(value: number) {
    return value
        .toFixed(2)
        .replace(/(\.\d*?)0+$/, '$1')
        .replace(/\.$/, '');
}

/**
 * Presentational results panel for a Snapshot proposal — per-choice score bars
 * plus a slot for the voter list. apps/web wraps it with the real proposal data
 * and the virtualized `SnapshotVotesList` in `Snapshot/SnapshotResults.tsx`.
 */
export const SnapshotResults = memo<SnapshotResultsProps>(function SnapshotResults({
    status,
    choices,
    scores,
    symbol,
    scoreTotal,
    votes,
    votesList,
}) {
    return (
        <div className="no-scrollbar flex flex-col overflow-auto max-md:h-[270px] md:h-[374px]">
            <div className="text-main text-base font-bold">
                {status === SnapshotState.Closed ? <Trans>Results</Trans> : <Trans>Current Results</Trans>}
            </div>
            <div className="bg-farcasterBg mt-2 flex flex-col gap-2 rounded-lg p-4">
                {choices.map((choice, index) => {
                    const score = scores[index] || 0;
                    return (
                        <div key={index}>
                            <div className="flex items-center justify-between">
                                <TextOverflowTooltip className="max-sm:block" placement="top" content={choice}>
                                    <div className="text-main truncate">{choice}</div>
                                </TextOverflowTooltip>
                                <div className="text-main flex gap-1 whitespace-nowrap">
                                    <span>{score > 1 ? nFormatter(score) : score.toFixed(2)}</span>
                                    <span>{symbol}</span>
                                    <span>{scoreTotal ? formatPercent(score / scoreTotal) : '0%'}</span>
                                </div>
                            </div>
                            <div className="bg-thirdMain mt-2 h-2 w-full rounded">
                                <div
                                    className="bg-lightHighlight h-full rounded"
                                    style={{
                                        width: `${scoreTotal ? formatBarWidth((score / scoreTotal) * 100) : 0}%`,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="text-main mb-2 mt-4 flex gap-1 text-base font-bold">
                <Trans>Votes</Trans>
                <span className="text-secondary">({votes.toLocaleString('en-US')})</span>
            </div>

            {votesList}
        </div>
    );
});
