/** Demo payload for the parallel port. Swap for a real activity API later. */
export const mockWrapped = {
    year: 2026,
    username: 'demo_user',
    displayName: 'Demo User',
    avatarLetter: 'D',
    avatarColor: 'var(--lilac)',
    fromFriend: 'demo_friend',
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
        dateLabel: '8月14日',
        text: '夏夜晚风，和朋友们在 Firefly 上聊到凌晨。今天也是认真看盘、认真冲浪的一天 🌊',
        replies: 86,
        reposts: 142,
        likes: 1936,
        likesVsAverage: 5,
    },
    market: {
        name: 'GTA VI',
        kind: '预测市场',
        trades: 86,
        sharePercent: 41,
        favoriteSub: 'Metacritic 评分',
        chips: [
            { label: '🎮 GTA VI 41%', active: true },
            { label: '🏆 电竞 23%', active: false },
            { label: '🗳️ 时事 19%', active: false },
            { label: '🎄 节日 8%', active: false },
            { label: '其他 9%', active: false },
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
        marketLabel: '📍 预测市场 · 「Demo 示例盘口」 · 3月',
    },
    friends: [
        { handle: 'demo_alice', letter: 'A', color: '#FF7AC6' },
        { handle: 'demo_bob', letter: 'B', color: '#FFE23D' },
        { handle: 'demo_carol', letter: 'C', color: '#16E08A' },
    ],
} as const;

export type WrappedMock = typeof mockWrapped;
