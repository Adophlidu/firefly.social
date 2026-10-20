import { memo, type ReactNode } from 'react';

import { TextOverflowTooltip } from '#/TextOverflowTooltip.js';

export interface SnapshotVoteRowProps {
    /** Linked avatar + voter name. The app wires its own Link / Avatar / ENS. */
    voter: ReactNode;
    /** The chosen option(s), already formatted by the app. */
    choiceLabel: string;
    /** Voting power, already formatted (e.g. `nFormatter(vp)`). */
    vpLabel: string;
    symbol: string;
}

/**
 * One row in a Snapshot proposal's voter list: voter and voting power on top,
 * the choice below (clamped to two lines, full text in a tooltip) so long
 * weighted / approval splits stay readable. apps/web wires the voter link and
 * formats the numbers in `components/Snapshot/SnapshotVotesList.tsx`.
 */
export const SnapshotVoteRow = memo<SnapshotVoteRowProps>(function SnapshotVoteRow({
    voter,
    choiceLabel,
    vpLabel,
    symbol,
}) {
    return (
        <div className="border-secondaryLine flex flex-col gap-1 border-b py-2">
            <div className="flex items-center justify-between gap-3 text-sm leading-[18px]">
                <div className="min-w-0 flex-1">{voter}</div>
                <span className="text-main shrink-0 whitespace-nowrap font-medium tabular-nums">
                    {vpLabel} {symbol}
                </span>
            </div>
            <TextOverflowTooltip className="max-sm:block" placement="top-start" content={choiceLabel} maxWidth={320}>
                <p className="text-secondary line-clamp-2 break-words text-xs leading-4">{choiceLabel}</p>
            </TextOverflowTooltip>
        </div>
    );
});
