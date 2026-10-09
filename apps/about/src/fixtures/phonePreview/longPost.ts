/**
 * "Long Post" feed — long-form articles (Paragraph/Mirror style). Static content,
 * no demo interaction.
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';
import type { Author } from '#/fixtures/phonePreview/shared.js';

export interface LongPost {
    id: string;
    author: Author;
    title: string;
    /** Short preview shown under the title. */
    excerpt: string;
    coverGradient: readonly [string, string];
    timestamp: string;
    readMins: number;
    collects: number;
    likes: number;
}

export const LONG_POSTS: LongPost[] = [
    {
        id: 'lp1',
        author: PROFILES.sage,
        title: 'Thinking in Cycles, Not in Candles',
        excerpt:
            'Most people lose money in crypto for a boring reason: they zoom in. The chart on a five-minute timeframe is pure noise. Step back far enough and the same chart looks like patience being rewarded. This is a short field guide to staying calm when everyone around you is not…',
        coverGradient: ['#10b981', '#065f46'],
        timestamp: '2d',
        readMins: 6,
        collects: 214,
        likes: 1280,
    },
    {
        id: 'lp2',
        author: PROFILES.quill,
        title: 'Owning Your Words: A Case for Onchain Writing',
        excerpt:
            'Every platform you write on is renting you an audience. The moment the algorithm changes, that audience is gone. Publishing onchain flips the relationship — your posts become collectible, portable, and impossible to delete from under you. Here is how I moved my whole archive…',
        coverGradient: ['#6366f1', '#3730a3'],
        timestamp: '4d',
        readMins: 9,
        collects: 96,
        likes: 540,
    },
    {
        id: 'lp3',
        author: PROFILES.nova,
        title: 'What Cross-Posting Taught Me About Communities',
        excerpt:
            'When you ship the same post to X, Farcaster, and Lens at once, you learn fast that the same words land very differently in each room. This is a builder’s notebook on tone, timing, and why one app for every network is more than a convenience…',
        coverGradient: ['#f43f5e', '#9f1239'],
        timestamp: '5d',
        readMins: 7,
        collects: 132,
        likes: 870,
    },
];
