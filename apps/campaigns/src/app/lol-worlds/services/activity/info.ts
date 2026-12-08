import { reportSwallowedError } from '@dimensiondev/campaign/observability/reportError';

import { requestFireflyApi } from '#/app/lol-worlds/campaign.js';
import { LOL_ACTIVITY_NAME } from '#/app/lol-worlds/constants/lolConfig.js';
import type { LolActivityStatus } from '#/app/lol-worlds/services/activity/types.js';

/**
 * LoL Worlds 2026 activity metadata from `/v1/activity/info?name=<slug>`
 * (public). The `id` is the numeric `activity_id` threaded into every
 * polymarket activity call.
 */
export interface ActivityInfo {
    id: number;
    name: string;
    title: string;
    sub_title: string;
    description: string;
    url: string;
    banner_url: string;
    cover_url: string;
    icon_url: string;
    ext: string;
    start_time: string;
    end_time: string;
    open_graph_url: string;
    /** 0 = not started, 1 = ongoing, 2 = ended */
    status: number;
    web_banner_url?: string;
    home_disable_show?: boolean;
}

/** Normalizes any date-ish value to an ISO string, or null when unusable. */
export function normalizeIsoTime(value: string | Date | undefined | null): string | null {
    if (value === null || value === undefined || value === '') return null;
    const ms = new Date(value).getTime();
    if (!Number.isFinite(ms)) return null;
    return new Date(ms).toISOString();
}

/**
 * Derives the 3-state lifecycle from the backend `status` + time window.
 * Promotes forward along the clock but never demotes, so the client can
 * self-correct at the start/end boundaries even when the backend's `status`
 * field lags behind.
 */
export function resolveActivityStatus(info: ActivityInfo, now = Date.now()): LolActivityStatus {
    // Authoritative — an admin-ended event stays ended regardless of the clock.
    if (info.status === 2) return 'ended';

    const start = new Date(info.start_time).getTime();
    const end = new Date(info.end_time).getTime();

    if (Number.isFinite(end) && now > end) return 'ended';
    if (Number.isFinite(start) && now >= start) return 'active';

    // Clock hasn't reached the start — honor whatever the backend last reported.
    return info.status === 1 ? 'active' : 'not_started';
}

/**
 * Fetches the campaign activity row. Always unauthenticated and never throws —
 * a null return (network failure / unknown slug) lets the UI fall back to the
 * static preview constants.
 */
export async function fetchLolActivityInfo(signal?: AbortSignal): Promise<ActivityInfo | null> {
    try {
        const data = await requestFireflyApi<ActivityInfo | null>('/v1/activity/info', {
            method: 'GET',
            query: { name: LOL_ACTIVITY_NAME },
            auth: false,
            signal,
        });
        return data ?? null;
    } catch (error) {
        reportSwallowedError(error, 'fetchLolActivityInfo');
        return null;
    }
}
