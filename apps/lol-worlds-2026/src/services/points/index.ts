/**
 * LoL Worlds 2026 points-contest client (FW-8288 backend).
 *
 * Endpoints under `/v1/lol-worlds/*` (public except `register`/`me`/`ledger`; the
 * leaderboard list is anonymous-readable, its `self` needs the JWT); every
 * decimal field arrives as an 8-dp string and is mapped to a number here. The
 * DTO mappers below are the single place to adjust if the wire format changes.
 * There is no separate activity wallet: the entry scores on the user's own
 * Polymarket account and funds move through the regular Polymarket flows.
 */

import {
    LEADERBOARD_PAGE_SIZE,
    POINTS_MOCK_ENABLED,
    SIGNUP_DEPOSIT_STEP,
    SIGNUP_MAX_DEPOSIT,
    SIGNUP_MIN_DEPOSIT,
} from '#/constants/lolConfig.js';
import { delay } from '#/helpers/delay.js';
import { requestFireflyApi } from '#/helpers/fireflyApi.js';
import { mockContestProfile, mockLeaderboardPage } from '#/services/points/mock.js';
import type {
    ContestProfile,
    ContestStatus,
    DepositRules,
    LeaderboardEntry,
    LeaderboardPage,
} from '#/services/points/types.js';

// --- DTOs (wire format: camelCase keys, 8-dp decimal strings) ---

export interface LolWorldsCardDto {
    id: number;
    /** '' while the entry is not scoring (legacy pending / eliminated / closed). */
    depositAddress: string;
    initialDeposit: string;
    pointRatio: string;
    currentPoints: string;
    frozenPoints: string;
    availablePoints: string;
    pnl: string;
    pnlPercent: string;
    winningPercent: string;
    status: ContestStatus;
    startedAt: string;
}

export interface LolWorldsSelfDto extends LolWorldsCardDto {
    /** null while not active. */
    rank: number | null;
    /** PnL-rate gap to the rank above; null at #1 or unranked. */
    gapToPrev: string | null;
}

export interface LolWorldsLeaderboardDto {
    /** Bare cards — rank is the offset within the ordering. */
    list: LolWorldsCardDto[];
    total: number;
    page: number;
    size: number;
    self: LolWorldsSelfDto | null;
}

// --- mapping helpers ---

function toNumber(value: string | null | undefined): number {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

export function mapProfileDto(dto: LolWorldsCardDto, rank?: number | null, rankGap?: number | null): ContestProfile {
    return {
        joined: true,
        entryId: dto.id,
        status: dto.status,
        depositAddress: dto.depositAddress ?? '',
        initialDeposit: toNumber(dto.initialDeposit),
        pointRatio: toNumber(dto.pointRatio),
        currentPoints: toNumber(dto.currentPoints),
        frozenPoints: toNumber(dto.frozenPoints),
        availablePoints: toNumber(dto.availablePoints),
        pnl: toNumber(dto.pnl),
        pnlUsd: toNumber(dto.pnl) * toNumber(dto.pointRatio),
        pnlPercent: toNumber(dto.pnlPercent),
        winningPercent: toNumber(dto.winningPercent),
        rank: rank ?? null,
        rankGap: rankGap ?? null,
        startedAt: dto.startedAt ?? null,
    };
}

export function mapLeaderboardItemDto(dto: LolWorldsCardDto, rank: number): LeaderboardEntry {
    return {
        entryId: dto.id,
        rank,
        depositAddress: dto.depositAddress ?? '',
        currentPoints: toNumber(dto.currentPoints),
        winningPercent: toNumber(dto.winningPercent),
        pnl: toNumber(dto.pnl),
        pnlUsd: toNumber(dto.pnl) * toNumber(dto.pointRatio),
        pnlPercent: toNumber(dto.pnlPercent),
    };
}

// --- API calls ---

/**
 * Signup bounds (public, no JWT). Rejects with 400 while the activity is not
 * open — callers fall back to the static constants meanwhile.
 */
export async function fetchDepositRules(signal?: AbortSignal): Promise<DepositRules> {
    if (POINTS_MOCK_ENABLED) {
        await delay(150);
        return { minDepositUsd: SIGNUP_MIN_DEPOSIT, maxDepositUsd: SIGNUP_MAX_DEPOSIT, stepUsd: SIGNUP_DEPOSIT_STEP };
    }

    return requestFireflyApi<DepositRules>('/v1/lol-worlds/deposit-rules', {
        auth: false,
        signal,
    });
}

/** Registers with the chosen initial deposit (USD) — returns the entry, active immediately. */
export async function registerContest(initialDeposit: number, signal?: AbortSignal): Promise<ContestProfile> {
    if (POINTS_MOCK_ENABLED) {
        await delay(600);
        return mockContestProfile(true);
    }

    const dto = await requestFireflyApi<LolWorldsCardDto>('/v1/lol-worlds/register', {
        method: 'POST',
        body: { initialDeposit },
        signal,
    });
    return mapProfileDto(dto);
}

/**
 * My latest entry. The backend answers `data: null` when the account never
 * joined — `allowNullData` passes that through so callers get null (signup CTA)
 * instead of an error. No rank — see fetchLeaderboardSelf.
 */
export async function fetchContestMe(signal?: AbortSignal): Promise<ContestProfile | null> {
    if (POINTS_MOCK_ENABLED) {
        await delay(300);
        // Mock: everyone is joined — flip to false to preview the signup CTA.
        return mockContestProfile(true);
    }

    const dto = await requestFireflyApi<LolWorldsCardDto | null>('/v1/lol-worlds/me', {
        allowNullData: true,
        signal,
    });
    return dto ? mapProfileDto(dto) : null;
}

/** My own rank + gap, from the leaderboard response's `self` (present on every page). */
export async function fetchLeaderboardSelf(signal?: AbortSignal): Promise<ContestProfile | null> {
    if (POINTS_MOCK_ENABLED) {
        await delay(300);
        return mockContestProfile(true);
    }

    const dto = await requestFireflyApi<LolWorldsLeaderboardDto>('/v1/lol-worlds/leaderboard', {
        query: { page: 1, size: 20 },
        signal,
    });
    return dto.self
        ? mapProfileDto(dto.self, dto.self.rank, dto.self.gapToPrev === null ? null : toNumber(dto.self.gapToPrev))
        : null;
}

/** One leaderboard page; ranks derive from the page offset (list items carry no rank). */
export async function fetchLeaderboardPage(
    page: number,
    pageSize: number = LEADERBOARD_PAGE_SIZE,
    signal?: AbortSignal,
): Promise<LeaderboardPage> {
    const safePage = Math.max(1, Math.floor(page));

    if (POINTS_MOCK_ENABLED) {
        await delay(300);
        return mockLeaderboardPage(safePage);
    }

    // auth: false — the list is public; fetchLeaderboardSelf keeps the JWT for `self`.
    const dto = await requestFireflyApi<LolWorldsLeaderboardDto>('/v1/lol-worlds/leaderboard', {
        query: { page: safePage, size: pageSize },
        auth: false,
        signal,
    });

    const totalCount = dto.total ?? 0;
    const firstRank = ((dto.page ?? safePage) - 1) * (dto.size ?? pageSize) + 1;
    return {
        items: (dto.list ?? []).map((item, index) => mapLeaderboardItemDto(item, firstRank + index)),
        totalCount,
        page: safePage,
        pageSize,
        totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    };
}

export { LEADERBOARD_PAGE_SIZE };
