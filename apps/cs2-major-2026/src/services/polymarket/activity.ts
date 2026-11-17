/**
 * Polymarket activity APIs (Mask-X-Backend `polymarket.controller.ts`), scoped
 * to the CS2 campaign by `activity_name`. Identity flows through
 * `proxy_address`, so the reads are public; only join needs the token.
 */

import { CS2_ACTIVITY_NAME } from '#/constants/cs2Config.js';
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import { shortenAddress } from '#/helpers/shortenAddress.js';
import type { Avatar } from '#/services/account/connection.js';

interface PnlRankDisplayInfoDto {
    ensHandle?: string;
    avatarUrl?: string;
    fireflyName?: string;
    fireflyUid?: string;
    fireflyAvatarUrl?: string;
}

interface PnlRankItemDto {
    pnl: number;
    rank: number;
    owner: string;
    proxy_address: string;
    displayInfo?: PnlRankDisplayInfoDto;
    /** Not in the contract yet: false when the user has no linked social account older than 3 months. */
    is_qualified?: boolean;
}

interface PnlRankRespDto {
    cursor?: string;
    total_page: number;
    total_count: number;
    items: PnlRankItemDto[];
}

interface RewardItemDto {
    /** `daily_reward` | `rank_reward` */
    reward_type: string;
    reward_amount: number;
    /** Unix seconds. */
    reward_time: number;
}

interface RewardRespDto {
    total_reward_amount: number;
    cursor?: string;
    reward_items: RewardItemDto[];
}

export interface ActivityTaskDto {
    is_join: boolean;
    is_complete_task: boolean;
    is_send_reward: boolean;
    is_reward: boolean;
    reward_amount: number;
}

export interface LeaderboardEntry {
    id: string;
    rank: number;
    nickname: string;
    avatar: Avatar;
    pnl: number;
    /** False only when the backend says so; unknown counts as qualified. */
    qualified: boolean;
}

export interface LeaderboardPage {
    items: LeaderboardEntry[];
    totalCount: number;
    totalPages: number;
}

type RewardType = 'daily_reward' | 'rank_reward';

interface RewardRecord {
    id: string;
    amount: number;
    type: RewardType;
    /** Unix seconds. */
    time: number;
}

export interface RewardsResponse {
    totalAmount: number;
    items: RewardRecord[];
    cursor: string | null;
}

function mapRankItem(item: PnlRankItemDto): LeaderboardEntry {
    const address = item.proxy_address || item.owner;
    const info = item.displayInfo;
    const nickname = info?.fireflyName?.trim() || info?.ensHandle?.trim() || shortenAddress(address);
    return {
        id: address.toLowerCase(),
        rank: item.rank,
        nickname,
        avatar: {
            url: info?.fireflyAvatarUrl?.trim() || info?.avatarUrl?.trim() || '',
            fallback: nickname.charAt(0).toUpperCase() || '?',
        },
        pnl: item.pnl,
        qualified: item.is_qualified !== false,
    };
}

/** One page of the PnL leaderboard; `page` is 1-based. */
export async function fetchLeaderboardPage(page: number, size: number, signal?: AbortSignal): Promise<LeaderboardPage> {
    const dto = await requestFireflyApi<PnlRankRespDto>('/v1/polymarket/activity/pnl/rank', {
        auth: false,
        query: { activity_name: CS2_ACTIVITY_NAME, cursor: (Math.max(1, page) - 1) * size, size },
        signal,
    });
    const totalCount = dto.total_count ?? 0;
    return {
        items: (dto.items ?? []).map(mapRankItem),
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / size)),
    };
}

/** The signed-in user's row for the pinned bar; null when they have none yet. */
export async function fetchMyLeaderboardEntry(
    proxyAddress: string,
    activityId: number | null,
    signal?: AbortSignal,
): Promise<LeaderboardEntry | null> {
    const dto = await requestFireflyApi<PnlRankItemDto | null>('/v1/polymarket/activity/pnl/profile', {
        auth: false,
        allowNullData: true,
        query: { proxy_address: proxyAddress.trim(), activity_id: activityId ?? undefined },
        signal,
    });
    if (!dto?.proxy_address?.trim()) return null;
    return mapRankItem(dto);
}

function mapRewardType(type: string): RewardType {
    return type === 'daily_reward' ? 'daily_reward' : 'rank_reward';
}

export async function fetchRewards(
    proxyAddress: string,
    cursor?: string,
    signal?: AbortSignal,
): Promise<RewardsResponse> {
    const dto = await requestFireflyApi<RewardRespDto>('/v1/polymarket/activity/reward', {
        auth: false,
        query: { proxy_address: proxyAddress.trim(), activity_name: CS2_ACTIVITY_NAME, size: 20, cursor },
        signal,
    });
    return {
        totalAmount: dto.total_reward_amount ?? 0,
        items: (dto.reward_items ?? []).map((item, index) => ({
            id: `${item.reward_type}-${item.reward_time}-${index}`,
            amount: item.reward_amount,
            type: mapRewardType(item.reward_type),
            time: item.reward_time,
        })),
        cursor: dto.cursor || null,
    };
}

/** Join flag + today's task status (GET /v2/polymarket/activity/task). */
export async function fetchActivityTask(proxyAddress: string, signal?: AbortSignal): Promise<ActivityTaskDto> {
    return requestFireflyApi<ActivityTaskDto>('/v2/polymarket/activity/task', {
        auth: false,
        query: { proxy_address: proxyAddress.trim(), activity_name: CS2_ACTIVITY_NAME },
        signal,
    });
}

/** 0 not completed, 1 completed, 2 in progress (today), 3 locked. */
export type DailyTaskStatus = 0 | 1 | 2 | 3;

export interface DailyTask {
    day_index: number;
    status: DailyTaskStatus;
}

/** The match-day check-in strip (GET /v1/polymarket/activity/user_daily_task). */
export async function fetchDailyTasks(proxyAddress: string, signal?: AbortSignal): Promise<DailyTask[]> {
    const data = await requestFireflyApi<{ task_items?: DailyTask[] }>('/v1/polymarket/activity/user_daily_task', {
        auth: false,
        query: { proxy_address: proxyAddress.trim(), activity_name: CS2_ACTIVITY_NAME },
        signal,
    });
    return data.task_items ?? [];
}

/** Registers the signed-in user for the campaign (POST /v1/polymarket/activity/join). */
export async function joinActivity(signal?: AbortSignal): Promise<string> {
    return requestFireflyApi<string>('/v1/polymarket/activity/join', {
        method: 'POST',
        body: {},
        signal,
    });
}
