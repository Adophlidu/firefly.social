/**
 * "DAO" feed — governance proposals. Static content, no demo interaction.
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';
import type { Author } from '#/fixtures/phonePreview/shared.js';

export type ProposalStatus = 'Active' | 'Passed' | 'Failed';

export interface Proposal {
    id: string;
    proposer: Author;
    title: string;
    summary: string;
    status: ProposalStatus;
    forPct: number; // 0..100
    votes: number;
    /** e.g. "ends in 2d" or "ended" */
    timing: string;
}

export const DAO_META = {
    name: 'Firefly DAO',
    token: 'FIRE',
    treasuryUsd: '$4.2M',
    members: '12.4k',
};

export const PROPOSALS: Proposal[] = [
    {
        id: 'FIP-021',
        proposer: PROFILES.nova,
        title: 'Fund a cross-platform creator grants round',
        summary:
            'Allocate 250,000 FIRE to a quarterly grants pool for creators publishing across X, Farcaster, and Lens.',
        status: 'Active',
        forPct: 78,
        votes: 3142,
        timing: 'ends in 2d',
    },
    {
        id: 'FIP-020',
        proposer: PROFILES.sage,
        title: 'Add a community-run price-alert relay',
        summary:
            'Stand up a decentralized relay so Firefly price alerts keep flowing even if a single provider goes down.',
        status: 'Active',
        forPct: 54,
        votes: 1890,
        timing: 'ends in 5d',
    },
    {
        id: 'FIP-019',
        proposer: PROFILES.quill,
        title: 'Make onchain posts collectible by default',
        summary: 'Enable one-tap collect on every long post, with a 5% creator royalty routed back to authors.',
        status: 'Passed',
        forPct: 91,
        votes: 5230,
        timing: 'ended',
    },
    {
        id: 'FIP-018',
        proposer: PROFILES.dexter,
        title: 'Subsidize gas for first-time swappers',
        summary: 'Cover gas for a user’s first three swaps to lower the onboarding cliff for new wallets.',
        status: 'Failed',
        forPct: 38,
        votes: 2104,
        timing: 'ended',
    },
];
