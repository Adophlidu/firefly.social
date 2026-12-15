import { campaign } from '#/app/wrapped-2026/campaign.js';

export type YearReviewPlatform = 'x' | 'farcaster' | 'lens' | 'bsky';

export type YearReviewCategoryKey = 'crypto' | 'sports' | 'esports' | 'politics' | 'finance' | 'weather' | 'other';

export interface YearReviewSocial {
    total_posts: number;
    /** UTC month; null when there are no posts. */
    peak_post_month: { month: number; label: string; count: number } | null;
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

export interface YearReviewWinRate {
    skip: boolean;
    peak_winrate_month: number | null;
    peak_winrate_label: string | null;
    peak_winrate_value: number | null;
    settled_count: number;
    best_single_trade: { market_title: string; outcome: string; profit: number } | null;
}

export interface YearReviewResult {
    social: YearReviewSocial;
    top_liked_post: YearReviewTopLikedPost;
    prediction: YearReviewPrediction;
    categories: YearReviewCategories;
    win_rate: YearReviewWinRate;
    greeting: { text: string; source: 'ai' | 'template' };
}

export type YearReviewStatus = 'queued' | 'running' | 'done' | 'failed';

export interface YearReviewJob {
    job_id: string;
    status: YearReviewStatus;
    step: 'queued' | 'collecting' | 'done' | 'failed';
    language: string;
    result: YearReviewResult | null;
    error: string | null;
    estimated_seconds: number;
}

/** Starts (or reuses, within 15 minutes) the year review job of the signed-in account. */
export function createYearReview(language: string, signal?: AbortSignal) {
    return campaign.requestFireflyApi<YearReviewJob>('/v1/year-review/2026', {
        method: 'POST',
        body: { language },
        signal,
    });
}

export function fetchYearReview(jobId: string, signal?: AbortSignal) {
    return campaign.requestFireflyApi<YearReviewJob>(`/v1/year-review/2026/${encodeURIComponent(jobId)}`, { signal });
}
