/**
 * Points-contest client for the LoL Worlds 2026 campaign.
 *
 * PROPOSED CONTRACT for FW-8288 (junlin) — modelled on the existing
 * `/v1/polymarket/activity/*` family:
 *
 *   GET  /v1/polymarket/activity/points/profile?proxy_address=<addr>
 *        → PointsProfileDto | null          (null = not joined)
 *   GET  /v1/polymarket/activity/points/rank?cursor=<offset>&size=<n>
 *        → { total_page, total_count, items: PointsRankItemDto[] }
 *   POST /v1/polymarket/activity/points/join   { initial_deposit }
 *        → ok
 *
 * Align final paths/fields with the backend when it ships; the DTO mappers
 * below are the single place to adjust.
 */

import { LEADERBOARD_PAGE_SIZE, POINTS_MOCK_ENABLED } from '#/constants/lolConfig.js';
import { delay } from '#/helpers/delay.js';
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import { mockContestProfile, mockLeaderboardPage } from '#/services/points/mock.js';
import type { ContestProfile, LeaderboardEntry, LeaderboardPage } from '#/services/points/types.js';

// --- DTOs (snake_case wire format) ---

export interface PointsProfileDto {
    status: 'active' | 'eliminated';
    initial_deposit: number;
    point_ratio: number;
    current_points: number;
    frozen_points: number;
    pnl: number;
    pnl_percent: number;
    winning_percent: number;
    rank?: number | null;
    rank_gap?: number | null;
    pnl_curve?: number[];
}

export interface PointsRankDisplayInfoDto {
    ensHandle?: string;
    avatarUrl?: string;
    fireflyName?: string;
    fireflyAvatarUrl?: string;
}

export interface PointsRankItemDto {
    rank: number;
    proxy_address: string;
    displayInfo?: PointsRankDisplayInfoDto;
    current_points: number;
    winning_percent: number;
    pnl: number;
    pnl_percent: number;
    is_eliminated?: boolean;
    pnl_curve?: number[];
}

export interface PointsRankRespDto {
    total_page: number;
    total_count: number;
    items: PointsRankItemDto[];
}

// --- mapping helpers ---

function shortenWalletAddress(address: string): string {
    const trimmed = address.trim();
    if (trimmed.length < 10) return trimmed;
    return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}

export function mapProfileDto(dto: PointsProfileDto): ContestProfile {
    return {
        joined: true,
        status: dto.status === 'eliminated' ? 'eliminated' : 'active',
        initialDeposit: dto.initial_deposit,
        pointRatio: dto.point_ratio,
        currentPoints: dto.current_points,
        frozenPoints: dto.frozen_points,
        pnl: dto.pnl,
        pnlPercent: dto.pnl_percent,
        winningPercent: dto.winning_percent,
        rank: dto.rank ?? null,
        rankGap: dto.rank_gap ?? null,
        pnlCurve: dto.pnl_curve ?? [],
    };
}

export function mapRankItemDto(dto: PointsRankItemDto): LeaderboardEntry {
    const info = dto.displayInfo;
    const fireflyName = info?.fireflyName?.trim();
    const nickname = fireflyName || info?.ensHandle?.trim() || shortenWalletAddress(dto.proxy_address);
    return {
        rank: dto.rank,
        proxyAddress: dto.proxy_address,
        nickname,
        avatarUrl: info?.fireflyAvatarUrl?.trim() || info?.avatarUrl?.trim() || '',
        currentPoints: dto.current_points,
        winningPercent: dto.winning_percent,
        pnl: dto.pnl,
        pnlPercent: dto.pnl_percent,
        isEliminated: !!dto.is_eliminated,
        pnlCurve: dto.pnl_curve ?? [],
    };
}

// --- API calls ---

/** My contest profile; null payload means the address never joined. */
export async function fetchPointsProfile(proxyAddress: string, signal?: AbortSignal): Promise<ContestProfile | null> {
    if (POINTS_MOCK_ENABLED) {
        await delay(300);
        // Mock: everyone is joined — flip to false to preview the signup CTA.
        return mockContestProfile(true);
    }

    const dto = await requestFireflyApi<PointsProfileDto | null>('/v1/polymarket/activity/points/profile', {
        auth: false,
        query: { proxy_address: proxyAddress.trim() },
        signal,
    });
    return dto ? mapProfileDto(dto) : null;
}

/** One leaderboard page; `cursor` is a zero-based offset (rank offset). */
export async function fetchPointsRankPage(
    page: number,
    pageSize: number = LEADERBOARD_PAGE_SIZE,
    signal?: AbortSignal,
): Promise<LeaderboardPage> {
    const safePage = Math.max(1, Math.floor(page));

    if (POINTS_MOCK_ENABLED) {
        await delay(300);
        return mockLeaderboardPage(safePage);
    }

    const dto = await requestFireflyApi<PointsRankRespDto>('/v1/polymarket/activity/points/rank', {
        auth: false,
        query: { cursor: (safePage - 1) * pageSize, size: pageSize },
        signal,
    });

    const totalCount = dto.total_count ?? 0;
    return {
        items: (dto.items ?? []).map(mapRankItemDto),
        totalCount,
        page: safePage,
        pageSize,
        totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    };
}

/** Joins the contest with the chosen initial deposit — requires an auth token. */
export async function joinPointsContest(initialDeposit: number, signal?: AbortSignal): Promise<void> {
    if (POINTS_MOCK_ENABLED) {
        await delay(600);
        return;
    }

    await requestFireflyApi<unknown>('/v1/polymarket/activity/points/join', {
        method: 'POST',
        body: { initial_deposit: initialDeposit },
        auth: true,
        signal,
    });
}

export { LEADERBOARD_PAGE_SIZE };
