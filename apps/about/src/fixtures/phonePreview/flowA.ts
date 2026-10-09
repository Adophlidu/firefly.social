/**
 * Flow A — Social Feed + Alerts (docs/FLOWS.md).
 * Cross-platform social feed with an embedded Firefly price-alert widget.
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';
import type { Author, SubTab, TopTab } from '#/fixtures/phonePreview/shared.js';

export interface PriceAlert {
    asset: 'ETH' | 'BTC';
    title: string;
    time: string;
    changePercent: number;
    highPrice: number;
    currency: string;
}

export interface PostImage {
    src: string;
    alt: string;
}

/** Open-graph link preview card under a post body. */
export interface LinkPreview {
    title: string;
    domain: string;
    url: string;
    /** Thumbnail src; falls back to a gradient tile when absent. */
    image?: string;
}

export interface FeedPost {
    author: Author;
    body: string;
    timestamp: string;
    likes: number;
    reposts?: number;
    replies?: number;
    /** Up to 4 attached images, arranged in a grid. */
    images?: PostImage[];
    /** Open-graph preview card for a link referenced in the body. */
    link?: LinkPreview;
    /** Replies shown on the post detail page (topic-relevant per post). */
    comments?: Comment[];
}

export interface FlowA {
    activeTopTab: TopTab;
    activeSubTab: SubTab;
    posts: FeedPost[];
}

export interface Comment {
    author: Author;
    body: string;
    timestamp: string;
    likes: number;
}

// Topic-relevant replies, one set per post (post.comments). The hero/alerts set
// doubles as the default fallback.
const ALERTS_COMMENTS: Comment[] = [
    {
        author: PROFILES.dexter,
        body: 'Mine went off in the supermarket. Had to finish buying eggs first.',
        timestamp: '12m',
        likes: 3,
    },
    {
        author: PROFILES.sage,
        body: 'I turned off everything except the two prices I actually care about.',
        timestamp: '8m',
        likes: 5,
    },
    { author: PROFILES.mochi, body: 'wait, you can set a custom threshold?', timestamp: '4m', likes: 1 },
];
const PATIENCE_COMMENTS: Comment[] = [
    {
        author: PROFILES.quill,
        body: 'The part about having a reason to sell before buying is the bit I needed.',
        timestamp: '32m',
        likes: 4,
    },
    {
        author: PROFILES.dexter,
        body: 'Bookmarking this for the next time I open a chart at 2am.',
        timestamp: '24m',
        likes: 2,
    },
    {
        author: PROFILES.tidepool,
        body: 'Wrote mine down too. One answer was just “vibes.” Sold.',
        timestamp: '18m',
        likes: 3,
    },
];
const DIP_COMMENTS: Comment[] = [
    { author: PROFILES.vega, body: 'That second screenshot is painfully familiar.', timestamp: '42m', likes: 6 },
    { author: PROFILES.luna, body: 'please tell me you left some cash this time', timestamp: '35m', likes: 3 },
    { author: PROFILES.cipher, body: 'Zoom out is free. Coffee is not.', timestamp: '28m', likes: 4 },
];
const COLLECT_COMMENTS: Comment[] = [
    { author: PROFILES.roxy, body: 'The colours in the first one!! Who made it?', timestamp: '1h', likes: 4 },
    { author: PROFILES.mochi, body: 'Sending you the artist’s profile in a sec.', timestamp: '55m', likes: 2 },
    { author: PROFILES.pixel, body: 'Would hang this above my desk immediately.', timestamp: '48m', likes: 3 },
];
const GAME_COMMENTS: Comment[] = [
    { author: PROFILES.gizmo, body: 'I said one more round forty minutes ago.', timestamp: '2h', likes: 7 },
    { author: PROFILES.koda, body: 'Does the progress carry over if I switch devices?', timestamp: '1h', likes: 1 },
    { author: PROFILES.tako, body: 'Round six before coffee is a lifestyle.', timestamp: '52m', likes: 5 },
];
const SHIP_COMMENTS: Comment[] = [
    {
        author: PROFILES.astra,
        body: 'The back button works now! Just tried it on my phone.',
        timestamp: '3h',
        likes: 3,
    },
    { author: PROFILES.nova, body: 'Finally 😅 that one took all afternoon.', timestamp: '3h', likes: 2 },
    { author: PROFILES.emberly, body: 'Shipping on a weeknight hits different.', timestamp: '2h', likes: 4 },
];
const MUSIC_COMMENTS: Comment[] = [
    { author: PROFILES.mochi, body: 'The bass at 1:42. Had to listen twice.', timestamp: '4h', likes: 5 },
    { author: PROFILES.roxy, body: 'That was the last thing we added before the export!', timestamp: '3h', likes: 3 },
    { author: PROFILES.blaze, body: 'Headphones on. That last minute is unreal.', timestamp: '2h', likes: 2 },
];
export const POST_COMMENTS = ALERTS_COMMENTS;
export const GENERIC_COMMENTS: Comment[] = [];

/** Reactions that land on the just-published post detail page, synced to the
 * live like count (see PostDetailOverlay). A different pool — different
 * voices, different length — per share kind, so a prediction win and a swap
 * don't read as the same canned moment. */
export const SHARED_POST_COMMENTS_BY_KIND: Record<'prediction' | 'swap', Comment[]> = {
    prediction: [
        { author: PROFILES.pixel, body: 'LFG 🔥 called it early', timestamp: 'now', likes: 0 },
        { author: PROFILES.cipher, body: 'okay this is actually clean', timestamp: 'now', likes: 1 },
        { author: PROFILES.emberly, body: 'screenshotting this for later', timestamp: 'now', likes: 0 },
    ],
    swap: [
        { author: PROFILES.bramble, body: 'clean entry, nice', timestamp: 'now', likes: 1 },
        { author: PROFILES.blaze, body: 'been eyeing that pair too, might follow', timestamp: 'now', likes: 0 },
        { author: PROFILES.tidepool, body: 'size looks right, respect', timestamp: 'now', likes: 0 },
    ],
};

/** Price alerts shared by the hero post widget and the Notifications tab (A3). */
export const PRICE_ALERTS: PriceAlert[] = [
    {
        asset: 'ETH',
        title: 'ETH Price Alert 📈',
        time: '20:00',
        changePercent: 8.16,
        highPrice: 2377.64,
        currency: 'USDT',
    },
    {
        asset: 'BTC',
        title: 'BTC Price Alert 📈',
        time: '19:49',
        changePercent: 3.23,
        highPrice: 74862,
        currency: 'USDT',
    },
];

export const FLOW_A: FlowA = {
    activeTopTab: 'Discover',
    activeSubTab: 'Posts',
    posts: [
        {
            // Hero post: verified Farcaster author cross-posting from X.
            author: { ...PROFILES.astra, crossPostPlatform: 'x' },
            body: 'BTC alert went off halfway through making breakfast. Finished the eggs before checking the chart. Personal growth.',
            timestamp: '18m',
            likes: 9,
            reposts: 1,
            replies: 4,
            comments: ALERTS_COMMENTS,
        },
        {
            author: PROFILES.sage,
            body: 'Spent Sunday writing down why I own each position. Two of them had no answer beyond “someone posted a chart.” Those were easy sells.',
            timestamp: '47m',
            likes: 38,
            reposts: 4,
            replies: 21,
            comments: PATIENCE_COMMENTS,
        },
        {
            author: { ...PROFILES.dexter, crossPostPlatform: 'farcaster' },
            body: 'Same chart, two very different moods. First screenshot was before coffee. Second one was after I remembered to zoom out.',
            timestamp: '6h',
            likes: 87,
            reposts: 12,
            replies: 33,
            comments: DIP_COMMENTS,
            images: [
                { src: '/about/posts/dexter-1.jpg', alt: 'Candlestick chart dipping' },
                { src: '/about/posts/dexter-2.jpg', alt: 'Portfolio P&L screenshot' },
            ],
        },
        {
            author: PROFILES.mochi,
            body: 'Picked this up last night. The colours remind me of the walk home from my old apartment. Going to see if the artist does prints.',
            timestamp: '8h',
            likes: 19,
            reposts: 19,
            replies: 7,
            comments: COLLECT_COMMENTS,
            images: [{ src: '/about/posts/mochi-1.jpg', alt: 'Pastel generative art piece' }],
        },
        {
            author: PROFILES.comet,
            body: 'Told myself I’d try one round before work. Anyway, I’m on round six. Anyone else playing this?',
            timestamp: '11h',
            likes: 64,
            reposts: 9,
            replies: 15,
            comments: GAME_COMMENTS,
            link: {
                title: 'Sonic Odyssey',
                domain: 'odyssey.sonic.game',
                url: 'https://odyssey.sonic.game',
                image: '/about/posts/og-sonic.jpg',
            },
        },
        {
            author: { ...PROFILES.nova, crossPostPlatform: 'lens' },
            body: 'Small release tonight: fixed the thing three of you messaged me about. Thanks for the screen recordings, especially the one with running commentary 😂',
            timestamp: '14h',
            likes: 27,
            reposts: 2,
            replies: 28,
            comments: SHIP_COMMENTS,
        },
        {
            author: PROFILES.roxy,
            body: 'Finally bounced the mix we’ve been arguing about for two weeks. Headphones on for the last minute — that’s my favourite bit.',
            timestamp: '1d',
            likes: 63,
            reposts: 8,
            replies: 52,
            comments: MUSIC_COMMENTS,
            images: [
                { src: '/about/posts/roxy-1.jpg', alt: 'Album cover art' },
                { src: '/about/posts/roxy-2.jpg', alt: 'Live show photo' },
                { src: '/about/posts/roxy-3.jpg', alt: 'Studio session' },
                { src: '/about/posts/roxy-4.jpg', alt: 'Waveform visual' },
            ],
        },
    ],
};
