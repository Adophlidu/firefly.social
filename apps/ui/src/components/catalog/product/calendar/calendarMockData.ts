import type { ParsedEvent } from '@dimensiondev/ui/calendar/calendarTypes';

/** Solid-color SVG data URI so demos render offline. */
function swatch(color: string): string {
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="${color}"/></svg>`)}`;
}

const DAY = 86_400_000;

export const MOCK_EVENT: ParsedEvent = {
    event_id: 'evt-1',
    event_source: 'luma',
    event_type: 'Meetup',
    event_title: 'ETHGlobal Pragma',
    event_description: 'A curated day of talks for protocol founders and researchers ahead of the main hackathon.',
    event_content: '',
    event_url: 'https://lu.ma/example',
    event_date: Date.now() + DAY,
    poster_url: swatch('#7c5cff'),
    event_full_location: 'Metropolitan Pavilion, New York, NY',
    host_name: 'ETHGlobal',
    host_avatar: swatch('#111827'),
};

export const MOCK_EVENT_NO_HOST: ParsedEvent = {
    ...MOCK_EVENT,
    event_id: 'evt-2',
    event_title: 'Open Coworking',
    event_description: 'Drop-in coworking for anyone in town for the conference.',
    event_date: Date.now() + 3 * DAY,
    event_full_location: 'Remote / Online',
    host_name: undefined,
    host_avatar: undefined,
    poster_url: swatch('#2563eb'),
};

export const MOCK_NEWS: ParsedEvent[] = [
    {
        ...MOCK_EVENT,
        event_id: 'news-1',
        event_type: 'Mainnet',
        event_title: 'Rollup X ships its Dencun-ready upgrade',
        event_description: 'Blob support and a 40% fee cut land on mainnet after two months on testnet.',
        project: { name: 'Rollup X', logo: swatch('#f59e0b'), links: [], description: '' },
    },
    {
        ...MOCK_EVENT,
        event_id: 'news-2',
        event_type: 'Token',
        event_title: 'Protocol Y opens its retro funding round',
        event_description:
            'Applications for the third retroactive public-goods round are open through the end of the month.',
        project: { name: 'Protocol Y', logo: swatch('#10b981'), links: [], description: '' },
    },
];

export const MOCK_ALLOWED_DATES: string[] = [-1, 0, 1, 2].map((offset) =>
    new Date(Date.now() + offset * DAY).toLocaleDateString(),
);
