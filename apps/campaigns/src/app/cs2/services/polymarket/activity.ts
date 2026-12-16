/**
 * Polymarket activity API still shared with other campaigns (reward history),
 * scoped to CS2 by `activity_name`. Identity flows through
 * `proxy_address`, so the reads are public.
 */

import { requestFireflyApi } from '#/app/cs2/campaign.js';
import { CS2_ACTIVITY_NAME } from '#/app/cs2/constants/cs2Config.js';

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
