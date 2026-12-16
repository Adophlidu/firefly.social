import { campaign } from '#/app/wrapped-2026/campaign.js';

export type YearReviewPlatform = 'x' | 'farcaster' | 'lens' | 'bsky';

export type YearReviewCategoryKey = 'crypto' | 'sports' | 'esports' | 'politics' | 'finance' | 'weather' | 'other';

export interface YearReviewSocial {
    total_posts: number;
    /** Busiest month in the job timezone; null when there are no posts. */
    peak_post_month: { month: number; label: string; count: number } | null;
    /** Always 12 entries, months 1 to 12, in the job timezone. */
    monthly_posts: Array<{ month: number; label: string; count: number }>;
    /** Busiest hour in the job timezone; null when there are no posts. */
    peak_hours: { start_hour: number; end_hour: number; label: string; count: number } | null;
    active_platforms: Array<{ id: YearReviewPlatform; name: string; count: number }>;
    bound_platforms: Array<{ id: YearReviewPlatform; name: string }>;
    /** No social account is bound: show Firefly in the platform area. */
    show_firefly: boolean;
    /** No counted posts this year; the page is still shown. */
    empty: boolean;
    /** Platforms that failed to load, not platforms without posts. */
    unavailable_platforms: YearReviewPlatform[];
}

export type YearReviewTopLikedPost =
    | { skip: true }
    | {
          skip: false;
          /** False when every post has 0 likes: the post is the latest one instead. */
          emphasize_likes: boolean;
          platform: YearReviewPlatform;
          id: string;
          text: string;
          /** UTC unix seconds. */
          created_at: number;
          like_count: number;
          /** Average likes per counted post, 1 decimal; may be 0. */
          average_like_count: number;
          reply_count: number;
          repost_count: number;
          quote_count: number;
      };

export interface YearReviewPrediction {
    empty: boolean;
    /** USD. */
    total_prediction_volume: number;
    peak_volume_month: { month: number; label: string; volume: number } | null;
    joined_events_count: number;
}

export interface YearReviewCategories {
    skip: boolean;
    /** `top[0]` is the hero, up to 3 more follow. */
    top: Array<{ key: YearReviewCategoryKey; label: string; percentage: number; volume: number }>;
}

export interface YearReviewTrade {
    market_title: string;
    /** Option text as is, not translated. */
    outcome: string;
    /** USD. */
    profit: number;
}

export interface YearReviewWinRate {
    skip: boolean;
    peak_winrate_month: number | null;
    peak_winrate_label: string | null;
    peak_winrate_value: number | null;
    settled_count: number;
    /** Always 12 entries; `win_rate` is null in a month without settled trades. */
    monthly: Array<{ month: number; label: string; settled_count: number; win_rate: number | null }>;
    best_single_trade: YearReviewTrade | null;
    /** Lowest realized profit; can be positive when the year had no loss. */
    worst_single_trade: YearReviewTrade | null;
}

export interface YearReviewResult {
    social: YearReviewSocial;
    top_liked_post: YearReviewTopLikedPost;
    prediction: YearReviewPrediction;
    categories: YearReviewCategories;
    win_rate: YearReviewWinRate;
    greeting: { text: string; source: 'ai' | 'template' };
    /** Timezone the months and peak hours were computed in. */
    time_zone?: string;
}

export type YearReviewStatus = 'queued' | 'running' | 'done' | 'failed';

export type YearReviewStep = 'queued' | 'social' | 'prediction' | 'greeting' | 'done' | 'failed' | 'collecting';

export interface YearReviewJob {
    job_id: string;
    status: YearReviewStatus;
    step: YearReviewStep;
    /** IANA zone the server actually used. Absent until the timezone-aware API is live. */
    time_zone?: string;
    language: string;
    result: YearReviewResult | null;
    error: string | null;
    estimated_seconds: number;
    /** People who have a saved 2026 review. Present on GET, not on POST. */
    hat_count?: number;
}

/** Starts (or reuses, within 15 minutes) the year review job of the signed-in account. */
export function createYearReview(language: string, timeZone: string, signal?: AbortSignal) {
    return campaign.requestFireflyApi<YearReviewJob>('/v1/year-review/2026', {
        method: 'POST',
        body: { language, time_zone: timeZone },
        signal,
    });
}

export function fetchYearReview(jobId: string, signal?: AbortSignal) {
    return campaign.requestFireflyApi<YearReviewJob>(`/v1/year-review/2026/${encodeURIComponent(jobId)}`, { signal });
}
