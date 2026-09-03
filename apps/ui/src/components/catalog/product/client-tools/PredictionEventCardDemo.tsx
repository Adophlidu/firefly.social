'use client';

import { PredictionEventCard, type PredictionEventCardData } from '@dimensiondev/ui/PredictionEventCard';
import { memo } from 'react';

const BINARY: PredictionEventCardData = {
    platform: 'polymarket',
    title: 'Will it rain in NYC today?',
    image: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/will-it-rain-in-nyc.png',
    endDate: Date.now() + 6 * 60 * 60 * 1000,
    volumeUsd: 1_250_000,
    closed: false,
    outcomes: [
        { label: 'Yes', percent: 62 },
        { label: 'No', percent: 38 },
    ],
    href: 'https://firefly.social/polymarket/event/will-it-rain-in-nyc-today',
};

const FIELD: PredictionEventCardData = {
    platform: 'polymarket',
    title: 'Who will win the 2028 election?',
    image: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/election.png',
    endDate: Date.parse('2028-11-07T00:00:00Z'),
    volumeUsd: 92_000_000,
    closed: false,
    outcomes: [
        { label: 'Candidate B', percent: 47 },
        { label: 'Candidate A', percent: 41 },
        { label: 'Candidate C', percent: 8 },
        { label: 'Candidate D', percent: 3 },
    ],
    href: 'https://firefly.social/polymarket/event/2028-election?type=multi',
};

const OPINION: PredictionEventCardData = {
    platform: 'opinion',
    title: 'Will BTC close above $150k this year?',
    image: 'https://media.firefly.land/opinion/btc.png',
    endDate: Date.parse('2026-12-31T00:00:00Z'),
    volumeUsd: 48_000,
    closed: false,
    outcomes: [
        { label: 'Yes', percent: 33 },
        { label: 'No', percent: 67 },
    ],
    href: 'https://firefly.social/opinion/event/9931',
};

export const PredictionEventBinaryDemo = memo(function PredictionEventBinaryDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionEventCard
                target={{ platform: 'polymarket', id: 'will-it-rain-in-nyc-today', multi: false }}
                data={BINARY}
            />
        </div>
    );
});

export const PredictionEventFieldDemo = memo(function PredictionEventFieldDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionEventCard
                target={{ platform: 'polymarket', id: 'presidential-election-winner-2028', multi: true }}
                data={FIELD}
            />
        </div>
    );
});

export const PredictionEventOpinionDemo = memo(function PredictionEventOpinionDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionEventCard target={{ platform: 'opinion', id: '9931', multi: false }} data={OPINION} />
        </div>
    );
});

export const PredictionEventPendingDemo = memo(function PredictionEventPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionEventCard target={{ platform: 'polymarket', id: 'x', multi: false }} data={BINARY} pending />
        </div>
    );
});

export const PredictionEventErrorDemo = memo(function PredictionEventErrorDemo() {
    // An unknown slug: the detail request resolves empty and the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <PredictionEventCard target={{ platform: 'polymarket', id: 'unsupported-demo-slug', multi: false }} />
        </div>
    );
});
