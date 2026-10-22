import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { gammaEventsToSportsList } from '#/helpers/prediction/category/gammaEventsToSportsList.js';
import type {
    PolymarketEventListData,
    PolymarketSportsMarketData,
    PolymarketSportsMarketTeam,
} from '#/providers/types/Firefly.js';

const TEAMS: PolymarketSportsMarketTeam[] = [
    { name: 'Gen.G', abbreviation: 'gen', color: '#a28120' },
    { name: 'Invictus Gaming', abbreviation: 'ig1', color: '#8a8a8a' },
];

interface GammaEventFixture {
    slug: string;
    startTime?: string | null;
    /** `null` leaves the field off entirely; undefined takes the fixture default. */
    startDate?: string | null;
    endDate?: string;
    parentEventId?: string | null;
    teams?: PolymarketSportsMarketTeam[] | null;
    moneyline?: PolymarketSportsMarketData | false;
}

function propMarket(): PolymarketSportsMarketData {
    return {
        slug: 'prop-market',
        outcomes: '["Yes", "No"]',
    } as PolymarketSportsMarketData;
}

function gammaEvent({
    slug,
    startTime,
    startDate,
    endDate,
    parentEventId,
    teams,
    moneyline = {
        slug,
        sportsMarketType: 'moneyline',
        // Gamma's non-ISO encoding — the mapper must not pass it through.
        gameStartTime: '2026-10-23 17:00:00+00',
        outcomes: '["Gen.G", "Invictus Gaming"]',
        outcomePrices: '["0.775", "0.225"]',
        teams: null,
    } as unknown as PolymarketSportsMarketData,
}: GammaEventFixture): PolymarketEventListData {
    return {
        id: slug,
        slug,
        // Gamma's startDate is the event's creation time.
        startDate: startDate === null ? undefined : (startDate ?? '2026-01-01T00:00:00Z'),
        endDate: endDate ?? '2026-12-01T00:00:00Z',
        markets: moneyline === false ? [propMarket()] : [moneyline, propMarket()],
        startTime,
        parentEventId,
        teams,
    } as unknown as PolymarketEventListData;
}

/** Local-day ISO timestamp `dayOffset` days from "now" (faked). */
function localDayAt(dayOffset: number, hour = 22): string {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hour, 0, 0, 0);
    return date.toISOString();
}

beforeEach(() => {
    // Local noon, away from every day/tomorrow boundary.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 22, 12, 0, 0));
});

afterEach(() => {
    vi.useRealTimers();
});

describe('gammaEventsToSportsList', () => {
    it('buckets matches by local start day', () => {
        const list = gammaEventsToSportsList(
            [
                gammaEvent({ slug: 'today-match', startTime: localDayAt(0) }),
                gammaEvent({ slug: 'tomorrow-match', startTime: localDayAt(1) }),
                gammaEvent({ slug: 'later-match', startTime: localDayAt(3) }),
            ],
            'Asia/Shanghai',
        );

        expect(list.timezone).toBe('Asia/Shanghai');
        expect(list.today.map((event) => event.slug)).toEqual(['today-match']);
        expect(list.tomorrow.map((event) => event.slug)).toEqual(['tomorrow-match']);
        expect(list.afterTomorrow.map((event) => event.slug)).toEqual(['later-match']);
        expect(list.live).toEqual([]);
        expect(list.closed).toEqual([]);
    });

    it('puts a match between its start and end times into live', () => {
        const list = gammaEventsToSportsList([
            gammaEvent({
                slug: 'in-play',
                startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
                endDate: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
            }),
        ]);

        expect(list.live.map((event) => event.slug)).toEqual(['in-play']);
        expect(list.today).toEqual([]);
    });

    it('normalizes the real start time onto the event and its moneyline market', () => {
        const startTime = localDayAt(0, 23);
        const [mapped] = gammaEventsToSportsList([gammaEvent({ slug: 'gen-ig1', startTime, teams: TEAMS })]).today;

        expect(mapped.startDate).toBe(startTime);
        const moneyline = mapped.markets?.find(
            (market) => (market as PolymarketSportsMarketData).sportsMarketType === 'moneyline',
        ) as PolymarketSportsMarketData;
        expect(moneyline.gameStartTime).toBe(startTime);
        // Gamma leaves the moneyline teams null; the event-level metadata fills them in.
        expect(moneyline.teams).toEqual(TEAMS);
    });

    it('falls back to the moneyline gameStartTime when startTime is absent', () => {
        const gameStartTime = localDayAt(1, 18);
        const [mapped] = gammaEventsToSportsList([
            gammaEvent({
                slug: 'no-start-time',
                startTime: null,
                moneyline: {
                    slug: 'no-start-time',
                    sportsMarketType: 'moneyline',
                    gameStartTime: gameStartTime.replace('T', ' ').replace('Z', '+00'),
                    outcomes: '["Gen.G", "Invictus Gaming"]',
                } as PolymarketSportsMarketData,
            }),
        ]).tomorrow;

        expect(mapped.startDate).toBe(gameStartTime);
    });

    it('drops series children, keeps top-level events', () => {
        const list = gammaEventsToSportsList([
            gammaEvent({ slug: 'parent', startTime: localDayAt(0) }),
            gammaEvent({ slug: 'child', startTime: localDayAt(0), parentEventId: '1234' }),
        ]);

        expect(list.today.map((event) => event.slug)).toEqual(['parent']);
    });

    it('keeps prop-only events for the displayable filter to drop, and untimeable events land after tomorrow', () => {
        const list = gammaEventsToSportsList([
            // No moneyline market — not a match, filtered at display time.
            gammaEvent({ slug: 'prop-only', moneyline: false, startDate: localDayAt(1, 9) }),
            // No resolvable start anywhere: no startTime, a moneyline without
            // gameStartTime, and no creation-time startDate either. (The default
            // moneyline's gameStartTime would resolve and land in a day bucket that
            // depends on the runner's timezone.)
            gammaEvent({
                slug: 'no-times',
                startTime: null,
                startDate: null,
                moneyline: {
                    slug: 'no-times',
                    sportsMarketType: 'moneyline',
                    outcomes: '["Gen.G", "Invictus Gaming"]',
                } as PolymarketSportsMarketData,
            }),
        ]);

        expect(list.tomorrow.map((event) => event.slug)).toEqual(['prop-only']);
        expect(list.afterTomorrow.map((event) => event.slug)).toEqual(['no-times']);
    });
});
