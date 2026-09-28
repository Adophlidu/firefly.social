import { FIREFLY_ROOT_URL, FIREFLY_ROOT_URL_DEV } from '@dimensiondev/constants/static';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/hotpot';

import { getAuthHeaders } from '#/lib/auth.js';

const IS_DEV_API = envs.external.NEXT_PUBLIC_FIREFLY_DEV_API === STATUS.Enabled;

/** Hardcoded in the backend (`T2049_HOTPOT_ACTIVITY_NAME`), so it is the same on prod and dev. */
export const HOTPOT_ACTIVITY_NAME = 't2049_hotpot_2026';
export const HOTPOT_ACTIVITY_NAME_IN_PAYLOAD = 'token2049';

const HOTPOT_API_ROOT = IS_DEV_API ? FIREFLY_ROOT_URL_DEV : FIREFLY_ROOT_URL;

export type ActivityStatus = 'upcoming' | 'ongoing' | 'ended';
export type MeStatus = 'not_registered' | 'registered' | 'eligible' | 'won' | 'ended';
export type TaskStatus = 'in_progress' | 'completed' | 'claimed' | null;
export type HotpotShop = 'Sands' | 'Square' | 'Bugis';
export type TaskName = 'share_event' | 'follow_users';

export interface HotpotActivity {
    name: string;
    title: string;
    sub_title: string;
    description: string;
    start_time: string;
    end_time: string;
    default_prize_amount: number;
    currency: string;
    shops: HotpotShop[];
    status: ActivityStatus;
}

export interface HotpotVoucher {
    code: string;
    prize_amount: number;
    currency: string;
    source: string;
    redeemed_at: string | null;
    redeemed_shop: HotpotShop | null;
    redeem_url: string;
}

export interface HotpotMe {
    status: MeStatus;
    registered: boolean;
    claimed_task_count: number;
    total_task_count: number;
    voucher: HotpotVoucher | null;
}

export interface HotpotWinner {
    account_id: number;
    display_name: string | null;
    handle?: string | null;
    avatar?: string | null;
    prize_amount: number;
    currency: string;
    round_no: number;
    created_at: string;
}

export interface FollowCondition {
    id: string;
    type: 'follow_users';
    score: number;
    handle: string;
    profileId?: string;
    status?: 'completed' | string;
}

export interface ShareCondition {
    id: string;
    type: 'share_event';
    score: number;
    tweet_id: string;
    mentions?: string[];
    min_platforms?: number;
}

export interface HotpotTask {
    id: number;
    taskName: TaskName | string;
    description?: string;
    sortIndex?: number;
    status: TaskStatus;
    progress?: {
        completedQuestCount: number;
        totalQuestCount: number;
    };
    config?: {
        validator: 'client' | 'backend' | string;
        conditions: Array<FollowCondition | ShareCondition | Record<string, unknown>>;
    };
}

interface ApiSuccess<T> {
    code: 0;
    data: T;
}

interface ApiFailure {
    code: number;
    error: string[];
    data: null;
}

export class HotpotApiError extends Error {
    readonly code: number;
    readonly messages: string[];

    constructor(code: number, messages: string[]) {
        super(messages[0] ?? `Hotpot API error ${code}`);
        this.name = 'HotpotApiError';
        this.code = code;
        this.messages = messages;
    }
}

async function request<T>(path: string, init?: RequestInit & { auth?: boolean }): Promise<T> {
    const { auth = false, headers: initHeaders, ...rest } = init ?? {};
    const headers = new Headers(initHeaders);
    if (!headers.has('Content-Type') && rest.body) {
        headers.set('Content-Type', 'application/json');
    }
    if (auth) {
        const authHeaders = await getAuthHeaders();
        for (const [key, value] of Object.entries(authHeaders)) {
            headers.set(key, value);
        }
    }

    const response = await fetch(`${HOTPOT_API_ROOT}${path}`, {
        ...rest,
        headers,
    });

    let body: ApiSuccess<T> | ApiFailure;
    try {
        body = (await response.json()) as ApiSuccess<T> | ApiFailure;
    } catch {
        throw new HotpotApiError(response.status, [`Request failed with HTTP ${response.status}`]);
    }

    if (body.code !== 0 || response.status >= 400) {
        const failure = body as ApiFailure;
        throw new HotpotApiError(
            failure.code || response.status,
            failure.error ?? [`Request failed with HTTP ${response.status}`],
        );
    }

    return (body as ApiSuccess<T>).data;
}

export function getActivity() {
    return request<HotpotActivity>('/v1/t2049-hotpot');
}

export function getWinners() {
    return request<HotpotWinner[]>('/v1/t2049-hotpot/winners');
}

export function getMe() {
    return request<HotpotMe>('/v1/t2049-hotpot/me', { auth: true });
}

export function register() {
    return request<{ registered: true }>('/v1/t2049-hotpot/register', {
        method: 'POST',
        auth: true,
    });
}

export function getTasks() {
    return request<{ tasks: HotpotTask[] }>(
        `/v1/task?activity_name=${encodeURIComponent(HOTPOT_ACTIVITY_NAME_IN_PAYLOAD)}`,
        {
            auth: true,
        },
    );
}

export function claimTask(taskName: TaskName) {
    return request<HotpotTask>('/v1/task/claim', {
        method: 'POST',
        auth: true,
        body: JSON.stringify({
            activity_name: HOTPOT_ACTIVITY_NAME_IN_PAYLOAD,
            task_name: taskName,
        }),
    });
}

export type RedeemLookupStatus = 'valid' | 'redeemed' | 'invalid';

export interface RedeemLookup {
    status: RedeemLookupStatus;
    code: string;
    prize_amount?: number;
    currency?: string;
    redeemed_at?: string | null;
    redeemed_shop?: HotpotShop | null;
    shops?: HotpotShop[];
}

export interface RedeemResult {
    code: string;
    prize_amount: number;
    currency: string;
    redeemed_shop: HotpotShop;
    redeemed_at: string;
}

export function getRedeemLookup(code: string) {
    return request<RedeemLookup>(`/v1/t2049-hotpot/redeem/${encodeURIComponent(code)}`);
}

export function redeemVoucher(code: string, shop: HotpotShop) {
    return request<RedeemResult>('/v1/t2049-hotpot/redeem', {
        method: 'POST',
        body: JSON.stringify({ code, shop }),
    });
}

/** Linked social accounts on the Firefly profile (used to detect X binding). */
export interface AccountConnections {
    twitter?: {
        connected?: Array<{ id?: string }>;
        unconnected?: Array<{ id?: string }>;
    };
}

export function getAccountConnections() {
    return request<AccountConnections>('/v1/accountConnection', { auth: true });
}
