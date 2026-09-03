'use client';

import type { SnapshotState } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { SnapshotResults as SnapshotResultsView } from '@dimensiondev/ui/SnapshotResults';
import { memo, Suspense } from 'react';

import { SnapshotVotesList } from '#/components/Snapshot/SnapshotVotesList.js';

interface SnapshotResultsProps {
    status: SnapshotState;
    choices: string[];
    scores: number[];
    symbol: string;
    scoreTotal: number;
    id: string;
    votes: number;
}

export const SnapshotResults = memo<SnapshotResultsProps>(function SnapshotResults({
    status,
    choices,
    scores,
    symbol,
    scoreTotal,
    id,
    votes,
}) {
    return (
        <SnapshotResultsView
            status={status}
            choices={choices}
            scores={scores}
            symbol={symbol}
            scoreTotal={scoreTotal}
            votes={votes}
            votesList={
                <Suspense fallback={<Loading className="h-auto !min-h-0 flex-1" />}>
                    <SnapshotVotesList id={id} />
                </Suspense>
            }
        />
    );
});
