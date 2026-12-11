/** Placeholder payload until the activity API is wired. Copy lives in messages. */
export const mockWrapped = {
    year: 2026,
    username: 'firefly',
    displayName: 'Firefly',
    avatarLetter: 'F',
    avatarColor: 'var(--lilac)',
    fromFriend: 'spark',
    hatPassCount: 128,
    posts: {
        total: 1284,
        peakMonth: 8,
        peakMonthCount: 212,
        peakHours: '22–24',
        monthlyHeights: [38, 46, 55, 50, 62, 58, 70, 100, 60, 66, 74, 80],
    },
    topPost: {
        network: 'Farcaster',
        replies: 86,
        reposts: 142,
        likes: 1936,
        likesVsAverage: 5,
    },
    market: {
        name: 'GTA VI',
        trades: 86,
        sharePercent: 41,
        chips: [
            { key: 'chipGta' as const, percent: 41, active: true },
            { key: 'chipEsports' as const, percent: 23, active: false },
            { key: 'chipNews' as const, percent: 19, active: false },
            { key: 'chipHoliday' as const, percent: 8, active: false },
            { key: 'chipOther' as const, percent: 9, active: false },
        ],
    },
    winRate: {
        bestMonth: 11,
        percent: 68.9,
        monthlyHeights: [52, 44, 60, 55, 48, 63, 58, 66, 61, 70, 100, 64],
        gaugeDashOffset: 242,
    },
    loss: {
        amountLabel: '-$326.40',
    },
    friends: [
        { handle: 'alice', letter: 'A', color: '#FF7AC6' },
        { handle: 'bob', letter: 'B', color: '#FFE23D' },
        { handle: 'carol', letter: 'C', color: '#16E08A' },
    ],
} as const;

export type WrappedMock = typeof mockWrapped;
