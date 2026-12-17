const DISPLAY_UID = /^\d+$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export interface Wrapped2026OgReview {
    social: { total_posts: number };
    top_liked_post: { skip: true } | { skip: false; like_count: number };
    categories: { top: Array<{ label: string }> };
    win_rate: { peak_winrate_month: number | null; peak_winrate_value: number | null };
}

export interface Wrapped2026OgCard {
    username: string;
    posts: string;
    likes: string;
    market: string;
    marketIsText: boolean;
    win: string;
}

function firstQueryValue(value: string | string[] | undefined) {
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

/** Display UID from the event query. `uid` is the link the OG card was requested for; `sid` is the share query. */
export function readWrappedReviewUid(uid: string | string[] | undefined, sid: string | string[] | undefined) {
    // Fall back to sid when uid is missing or not a display UID.
    return [firstQueryValue(uid), firstQueryValue(sid)].find((value) => DISPLAY_UID.test(value)) ?? null;
}

export function wrapped2026OgImagePath(uid: string) {
    return `/api/og/wrapped-2026/image?uid=${encodeURIComponent(uid)}`;
}

function formatCount(value: number) {
    return value.toLocaleString('en-US');
}

export function wrapped2026OgCard(username: string, review: Wrapped2026OgReview): Wrapped2026OgCard {
    const market = review.categories.top[0]?.label?.trim() ?? '';
    const month = review.win_rate.peak_winrate_month;
    const pct = review.win_rate.peak_winrate_value;
    const monthLabel = month && month >= 1 && month <= 12 ? MONTHS[month - 1] : null;

    return {
        username: username.trim() || 'Firefly',
        posts: formatCount(review.social.total_posts),
        likes: review.top_liked_post.skip ? '-' : formatCount(review.top_liked_post.like_count),
        market: market ? `${market} prediction` : '-',
        marketIsText: !!market,
        win: monthLabel && pct !== null ? `${monthLabel} ${pct}%` : '-',
    };
}
