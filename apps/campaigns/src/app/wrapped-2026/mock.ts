/** Placeholder data the year review API does not return yet. Copy lives in messages. */
export const mockWrapped = {
    year: 2026,
    avatarColor: 'var(--lilac)',
    fromFriend: 'spark',
    hatPassCount: 128,
    posts: {
        peakHours: '22–24',
        monthlyHeights: [38, 46, 55, 50, 62, 58, 70, 100, 60, 66, 74, 80],
    },
    topPost: {
        likesVsAverage: 5,
    },
    winRate: {
        monthlyHeights: [52, 44, 60, 55, 48, 63, 58, 66, 61, 70, 100, 64],
    },
    loss: {
        amount: 326.4,
    },
    friends: [
        { handle: 'alice', letter: 'A', color: '#FF7AC6' },
        { handle: 'bob', letter: 'B', color: '#FFE23D' },
        { handle: 'carol', letter: 'C', color: '#16E08A' },
    ],
} as const;
