/**
 * CS2 Major campaign APIs (`/v1/cs2-major/*`). State and leaderboard are
 * public; a token, when present, adds the caller's join and qualification.
 * Times always come from the backend.
 */

import type { Avatar } from '@dimensiondev/campaign/app/account';

import { requestFireflyApi } from '#/configs/campaign.js';

export type CampaignActivityStatus = 'not_started' | 'active' | 'ended';

type Cs2Phase = 'upcoming' | 'live' | 'ended';

/** `social` account under 3 months, `wallet` no trading address, `deleted` Polymarket account deleted. */
type Cs2UnmetReason = 'social' | 'wallet' | 'deleted';

export interface Cs2State {
    phase: Cs2Phase;
    /** Public leaderboard period: 1 until period 2 starts, then 2. */
    period: number;
    periodStart: string;
    periodEnd: string;
    /** End of the whole campaign; the countdown target. */
    activityEnd: string;
    joined: boolean;
    /** Checked by the stats job and `unmet` is empty. */
    qualified: boolean;
    unmet: Cs2UnmetReason[];
    /** Whether the stats job has checked this joiner yet. */
    checked: boolean;
}

interface LeaderboardItemDto {
    rank: number;
    accountId: string;
    /** Polymarket trading address; empty when unknown. The native app opens its prediction profile from it. */
    walletAddress?: string | null;
    displayName: string | null;
    avatar: string | null;
    pnl: string;
    rewardUsd: number | null;
}

interface LeaderboardSelfDto {
    qualified: boolean;
    unmet: Cs2UnmetReason[];
    checked: boolean;
    rank: number | null;
    pnl: string | null;
    rewardUsd: number | null;
    displayName: string | null;
    avatar: string | null;
}

interface LeaderboardDto {
    period: number;
    list: LeaderboardItemDto[] | null;
    total: number;
    self: LeaderboardSelfDto | null;
}

export interface LeaderboardEntry {
    /** Firefly account id; opens `/profile/firefly/:id/trades/predictions` on the web. */
    id: string;
    /** Polymarket trading address; null makes the native app fall back to the web profile. */
    walletAddress: string | null;
    rank: number;
    nickname: string;
    avatar: Avatar;
    pnl: number;
    /** Display prize in USD; null from rank 6 on. */
    reward: number | null;
}

export interface LeaderboardSelf {
    /** Null while unqualified or not on the board yet. */
    rank: number | null;
    nickname: string | null;
    avatar: Avatar;
    pnl: number;
    qualified: boolean;
    checked: boolean;
}

export interface LeaderboardPage {
    period: number;
    items: LeaderboardEntry[];
    totalCount: number;
    totalPages: number;
    /** The caller's row; null when signed out or not joined. */
    self: LeaderboardSelf | null;
}

/** Maps the backend phase to the CTA status; a live phase past `activityEnd` counts as ended. */
export function resolveActivityStatus(state: Cs2State, now = Date.now()): CampaignActivityStatus {
    if (state.phase === 'ended') return 'ended';
    if (state.phase === 'upcoming') return 'not_started';
    const end = Date.parse(state.activityEnd);
    return Number.isFinite(end) && now > end ? 'ended' : 'active';
}

function parsePnl(value: string | null): number {
    const pnl = Number(value);
    return Number.isFinite(pnl) ? pnl : 0;
}

function toAvatar(url: string | null, name: string): Avatar {
    return { url: url?.trim() ?? '', fallback: name.charAt(0).toUpperCase() || '?' };
}

export function mapLeaderboard(dto: LeaderboardDto, size: number): LeaderboardPage {
    const totalCount = dto.total ?? 0;
    const self = dto.self;
    const selfName = self?.displayName?.trim() || null;
    return {
        period: dto.period,
        items: (dto.list ?? []).map((item) => {
            const nickname = item.displayName?.trim() || item.accountId.slice(0, 8);
            return {
                id: item.accountId,
                walletAddress: item.walletAddress?.trim() || null,
                rank: item.rank,
                nickname,
                avatar: toAvatar(item.avatar, nickname),
                pnl: parsePnl(item.pnl),
                reward: item.rewardUsd,
            };
        }),
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / size)),
        self: self
            ? {
                  rank: self.rank,
                  nickname: selfName,
                  avatar: toAvatar(self.avatar, selfName ?? ''),
                  pnl: parsePnl(self.pnl),
                  qualified: self.qualified,
                  checked: self.checked,
              }
            : null,
    };
}

export function fetchCs2State(signal?: AbortSignal): Promise<Cs2State> {
    return requestFireflyApi<Cs2State>('/v1/cs2-major/state', { auth: 'optional', signal });
}

/** One page of the current period's PnL board; `page` is 1-based. */
export async function fetchLeaderboardPage(page: number, size: number, signal?: AbortSignal): Promise<LeaderboardPage> {
    const dto = await requestFireflyApi<LeaderboardDto>('/v1/cs2-major/leaderboard', {
        auth: 'optional',
        query: { page: Math.max(1, page), size },
        signal,
    });
    return mapLeaderboard(dto, size);
}

/** Joins the signed-in user; repeat calls are no-ops on the backend. */
export function joinCs2Major(signal?: AbortSignal): Promise<{ joined: boolean; created: boolean }> {
    return requestFireflyApi('/v1/cs2-major/join', { method: 'POST', signal });
}
