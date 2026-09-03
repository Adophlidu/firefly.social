'use client';

import { SnapshotState } from '@dimensiondev/enums';
import { SnapshotCard } from '@dimensiondev/ui/SnapshotCard';
import { SnapshotResults } from '@dimensiondev/ui/SnapshotResults';
import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';
import { SnapshotVoteRow } from '@dimensiondev/ui/SnapshotVoteRow';
import { memo, type ReactNode, useState } from 'react';

const CHOICES = ['For', 'Against', 'Abstain'];
const SCORES = [1_284_930, 342_110, 88_400];
const SCORE_TOTAL = SCORES.reduce((total, score) => total + score, 0);
const SYMBOL = 'OP';

const BODY_PARAGRAPHS = [
    'This proposal allocates 3,000,000 OP to fund the next season of community grants. Grants are distributed by the Grants Council across three tracks: builders, growth experiments, and public goods.',
    'Rationale: the previous season deployed capital efficiently and onboarded 40+ teams. Continuing the program keeps momentum while the council iterates on measurement.',
    'Milestones: council ratification in week 1, application window in weeks 2–5, first disbursements in week 7. Unspent funds return to the treasury at season end.',
];

function SpaceHeader({ time }: { time: string }) {
    return (
        <div className="flex items-center gap-2">
            <span className="size-[18px] shrink-0 rounded-full bg-gradient-to-br from-[#ff0420] to-[#ff8a8a]" />
            <span className="min-w-0 truncate text-medium leading-5 text-secondary">
                <strong className="font-bold">Optimism Collective</strong> by{' '}
                <strong className="font-bold">vitalik.eth</strong>
            </span>
            <span className="shrink-0 whitespace-nowrap text-medium leading-5 text-secondary">{time}</span>
        </div>
    );
}

function ProposalBody() {
    return (
        <div className="no-scrollbar flex flex-col gap-3 overflow-auto text-sm leading-[18px] text-secondary max-md:h-[270px] md:h-[374px]">
            <p className="text-base font-bold text-main">Summary</p>
            {BODY_PARAGRAPHS.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
            ))}
        </div>
    );
}

const DEMO_VOTERS: Array<{ name: string; choice: string; vp: string }> = [
    { name: 'stani.eth', choice: 'For', vp: '128.4K' },
    { name: '0x8f3e…9c21', choice: 'For', vp: '54.9K' },
    { name: 'lefteris.eth', choice: 'Against', vp: '31.2K' },
];

function DemoVotesList() {
    return (
        <div className="flex flex-col">
            {DEMO_VOTERS.map((voter) => (
                <SnapshotVoteRow
                    key={voter.name}
                    voter={
                        <div className="flex w-[120px] shrink-0 items-center gap-1 truncate">
                            <span className="size-[14px] shrink-0 rounded-full bg-gradient-to-br from-[#f97316] to-[#ec4899]" />
                            <span className="truncate text-main">{voter.name}</span>
                        </div>
                    }
                    choiceLabel={voter.choice}
                    vpLabel={voter.vp}
                    symbol={SYMBOL}
                />
            ))}
        </div>
    );
}

function DemoResults({ status }: { status: SnapshotState }) {
    return (
        <SnapshotResults
            status={status}
            choices={CHOICES}
            scores={SCORES}
            symbol={SYMBOL}
            scoreTotal={SCORE_TOTAL}
            votes={DEMO_VOTERS.length}
            votesList={<DemoVotesList />}
        />
    );
}

function VotePanel() {
    const [value, setValue] = useState<number | undefined>(1);
    return (
        <>
            <SnapshotSingleChoices choices={CHOICES} value={value} onChange={setValue} />
            <button
                type="button"
                className="w-full rounded-full bg-lightHighlight py-2 text-sm font-bold leading-[18px] text-white disabled:opacity-40"
                disabled={value === undefined}
            >
                Vote
            </button>
        </>
    );
}

function DemoFrame({ children }: { children: ReactNode }) {
    return <div className="w-full max-w-[510px]">{children}</div>;
}

export const SnapshotCardActiveDemo = memo(function SnapshotCardActiveDemo() {
    return (
        <DemoFrame>
            <SnapshotCard
                status={SnapshotState.Active}
                title="FIP-42: Fund the next season of community grants with 3M OP"
                spaceHeader={<SpaceHeader time="2h" />}
                proposalBody={<ProposalBody />}
                results={<DemoResults status={SnapshotState.Active} />}
                votePanel={<VotePanel />}
            />
        </DemoFrame>
    );
});

export const SnapshotCardNotFoundDemo = memo(function SnapshotCardNotFoundDemo() {
    return (
        <DemoFrame>
            <SnapshotCard
                statusSlot={
                    <span className="self-start rounded-full bg-lightMain px-3 py-[2px] text-sm leading-[18px] text-lightBottom opacity-40">
                        Not Found
                    </span>
                }
                title="FIP-40: Proposal body could not be loaded"
                proposalBody={<ProposalBody />}
            />
        </DemoFrame>
    );
});

export const SnapshotVoteRowDemo = memo(function SnapshotVoteRowDemo() {
    return (
        <div className="w-full max-w-[420px]">
            <DemoVotesList />
        </div>
    );
});

export const SnapshotCardClosedDemo = memo(function SnapshotCardClosedDemo() {
    return (
        <DemoFrame>
            <SnapshotCard
                status={SnapshotState.Passed}
                title="FIP-38: Adjust sequencer fee split for Q2"
                spaceHeader={<SpaceHeader time="12d" />}
                proposalBody={<ProposalBody />}
                results={<DemoResults status={SnapshotState.Closed} />}
            />
        </DemoFrame>
    );
});
