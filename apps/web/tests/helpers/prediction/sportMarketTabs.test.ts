import { describe, expect, it } from 'vitest';

import {
    extractPlayerName,
    extractSetNumber,
    extractTeamName,
    getSportMarketTabs,
    parseGameNumberFromQuestion,
    playerGroupKey,
    teamTotalsPeriod,
} from '#/helpers/prediction/sportMarketTabs.js';
import type { BetsMarketDataForUI, SportTeam } from '#/types/prediction.js';
import { SportMarketGroupType } from '#/types/prediction.js';

const homeTeam: SportTeam = { name: 'Qatar', abbreviation: 'qat', color: '#96173D' };
const awayTeam: SportTeam = { name: 'Switzerland', abbreviation: 'che', color: '#DA291C' };

/** Build a BetsMarketDataForUI with required fields pre-filled; override what matters. */
function mk(overrides: Partial<BetsMarketDataForUI>): BetsMarketDataForUI {
    return {
        id: 'id',
        conditionId: 'cond',
        questionId: 'id',
        title: '',
        volume: '0',
        isResolved: false,
        isClosed: false,
        createTime: 0,
        outcomes: [],
        ...overrides,
    };
}

describe('extractTeamName — locale-independent team resolution', () => {
    const market = (slug: string | undefined, groupItemTitle: string) =>
        mk({ slug, groupItemTitle, title: groupItemTitle });

    it('resolves home/away from the slug side regardless of (inconsistent) zh titles', () => {
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-team-total-home-0pt5', '卡塔尔 大/小 0.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Qatar');
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-team-total-home-1pt5', '卡塔尔 O/U 1.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Qatar');
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-team-total-home-2pt5', 'Qatar O/U 2.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Qatar');
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-team-total-away-2pt5', '瑞士 O/U 2.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Switzerland');
    });

    it('resolves team corners and half team-totals slugs', () => {
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-corners-team-home-1pt5', '卡塔尔角球: O/U 1.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Qatar');
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-corners-team-away-4pt5', '瑞士角球: O/U 4.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Switzerland');
        expect(
            extractTeamName(
                market('fifwc-qat-che-2026-06-13-second-half-team-total-home-1pt5', '卡塔尔 下半场 大/小 1.5'),
                homeTeam,
                awayTeam,
            ),
        ).toBe('Qatar');
    });

    it('falls back to the English title regex when the slug has no -home-/-away- segment', () => {
        expect(extractTeamName(market('some-event-team-totals-x', 'Argentina O/U 0.5'), homeTeam, awayTeam)).toBe(
            'Argentina',
        );
    });

    it('returns a stable "Home"/"Away" when teams are unavailable', () => {
        expect(extractTeamName(market('fifwc-qat-che-2026-06-13-team-total-home-0pt5', '卡塔尔 大/小 0.5'))).toBe(
            'Home',
        );
        expect(extractTeamName(market('fifwc-qat-che-2026-06-13-team-total-away-0pt5', '瑞士 大/小 0.5'))).toBe('Away');
    });
});

describe('parseGameNumberFromQuestion — locale-independent game/map number', () => {
    it('extracts the number from sportsMarketType', () => {
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'game_1_winner' }))).toBe(1);
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'map_2_handicap' }))).toBe(2);
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'round_handicap_game_3' }))).toBe(3);
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'game_4_lol_penta_kill' }))).toBe(4);
    });

    it('extracts the number from the slug when the type lacks it', () => {
        expect(
            parseGameNumberFromQuestion(
                mk({ sportsMarketType: 'lol_both_teams_baron', slug: 'series-game-2-lol-both-teams-baron' }),
            ),
        ).toBe(2);
    });

    it('falls back to the English question text', () => {
        expect(
            parseGameNumberFromQuestion(mk({ sportsMarketType: 'lol_first_blood', question: 'Game 1: First Blood?' })),
        ).toBe(1);
    });

    it('returns null when no signal is present', () => {
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'lol_penta_kill' }))).toBeNull();
    });

    it('does not match a type without a digit (no false positive)', () => {
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'game_winner' }))).toBeNull();
        expect(parseGameNumberFromQuestion(mk({ sportsMarketType: 'child_moneyline' }))).toBeNull();
    });
});

describe('extractSetNumber — locale-independent tennis set number', () => {
    it('extracts the set number from the slug', () => {
        expect(extractSetNumber(mk({ sportsMarketType: 'tennis_set_winner', slug: 'atp-match-set-2-winner' }))).toBe(2);
        expect(
            extractSetNumber(mk({ sportsMarketType: 'tennis_set_games_totals', slug: 'atp-match-set3-games' })),
        ).toBe(3);
    });

    it('falls back to the English question text', () => {
        expect(extractSetNumber(mk({ sportsMarketType: 'tennis_set_winner', question: 'Set 3 Winner' }))).toBe(3);
    });

    it('returns null when no signal is present', () => {
        expect(extractSetNumber(mk({ sportsMarketType: 'tennis_set_winner' }))).toBeNull();
    });
});

describe('playerGroupKey / extractPlayerName — merge a player’s prop lines (locale-independent)', () => {
    it('groups a player’s gte1/2/3 markets to one key, even with mixed-language messy titles', () => {
        const base = 'fifwc-qat-che-2026-06-13-goals-breel-embolo';
        expect(playerGroupKey(mk({ slug: `${base}-gte1`, title: 'Breel Embolo: 1+ 进球' }))).toBe(base);
        expect(playerGroupKey(mk({ slug: `${base}-gte2`, title: 'Breel Embolo: 2+ 进球' }))).toBe(base);
        expect(playerGroupKey(mk({ slug: `${base}-gte3`, title: '布雷尔·恩博洛：3+ 进球' }))).toBe(base);
    });

    it('keeps different players apart', () => {
        expect(playerGroupKey(mk({ slug: 'm-goals-dan-ndoye-gte1' }))).not.toBe(
            playerGroupKey(mk({ slug: 'm-goals-breel-embolo-gte1' })),
        );
    });

    it('falls back to the title-derived name when the slug lacks -gteN', () => {
        expect(playerGroupKey(mk({ slug: 'm-goals-dan-ndoye', title: '丹·恩多耶：1+ 进球' }))).toBe('丹·恩多耶');
    });

    it('extractPlayerName strips half-width and full-width colons', () => {
        expect(extractPlayerName(mk({ title: 'Breel Embolo: 1+ 进球' }))).toBe('Breel Embolo');
        expect(extractPlayerName(mk({ title: '丹·恩多耶：1+ 进球' }))).toBe('丹·恩多耶');
        expect(extractPlayerName(mk({ title: '丹·恩多耶' }))).toBe('丹·恩多耶');
    });
});

describe('teamTotalsPeriod — disambiguate 1H/2H team totals', () => {
    it('labels soccer first/second-half team totals as 1H/2H', () => {
        expect(teamTotalsPeriod('soccer_first_half_team_totals')).toBe('1H');
        expect(teamTotalsPeriod('soccer_second_half_team_totals')).toBe('2H');
    });

    it('labels basketball first-half team totals as 1H', () => {
        expect(teamTotalsPeriod('first_half_team_totals')).toBe('1H');
    });

    it('returns undefined for full-game team totals (no qualifier)', () => {
        expect(teamTotalsPeriod('team_totals')).toBeUndefined();
        expect(teamTotalsPeriod('soccer_team_totals')).toBeUndefined();
    });
});

describe('getSportMarketTabs — Team to Advance (knockout soccer)', () => {
    it('renders soccer_team_to_advance first in the Game Lines tab as a moneyline section', () => {
        const advance = mk({
            sportsMarketType: 'soccer_team_to_advance',
            title: 'Team to Advance',
            slug: 'fifwc-bra-jpn-2026-06-29-team-to-advance',
            outcomes: [
                { id: 'home', label: 'Brazil', price: '0.6' },
                { id: 'away', label: 'Japan', price: '0.4' },
            ],
        });
        const moneyline = mk({
            sportsMarketType: 'soccer_moneyline',
            title: 'Moneyline',
            outcomes: [
                { id: 'home', label: 'Brazil', price: '0.5' },
                { id: 'away', label: 'Japan', price: '0.5' },
            ],
        });
        const tabs = getSportMarketTabs([moneyline, advance], homeTeam, awayTeam);
        const gameLines = tabs.find((t) => t.key === 'game-lines');
        expect(gameLines).toBeDefined();
        // Team to Advance is pinned to the top of Game Lines (knockout headline market).
        expect(gameLines!.sections[0].sportsMarketType).toBe('soccer_team_to_advance');
        const section = gameLines!.sections.find((s) => s.sportsMarketType === 'soccer_team_to_advance');
        expect(section).toBeDefined();
        expect(section!.renderAs).toBe(SportMarketGroupType.Moneyline);
    });
});

describe('getSportMarketTabs — LoL novelty markets dropped to match Polymarket (FW-7861)', () => {
    const blueTeam: SportTeam = { name: 'T1', abbreviation: 't1', color: '#E2012D' };
    const redTeam: SportTeam = { name: 'GenG', abbreviation: 'geng', color: '#AA824F' };

    const noveltyTypes = [
        'lol_both_teams_baron',
        'lol_both_teams_dragon',
        'lol_both_teams_inhibitors',
        'lol_quadra_kill',
        'lol_penta_kill',
    ];

    it('drops the game_N_-prefixed novelty markets so per-game tabs only show Polymarket types', () => {
        const markets = [
            // The three Polymarket-rendered per-game types
            mk({ sportsMarketType: 'game_1_first_blood_game', question: 'Game 1: First Blood?' }),
            mk({ sportsMarketType: 'game_1_kill_over_under_game', question: 'Game 1: Kill Totals' }),
            mk({
                sportsMarketType: 'game_1_lol_odd_even_total_kills',
                question: 'Game 1: Odd/Even Total Kills',
            }),
            // The five novelty types Polymarket loads but does NOT render (prefixed form)
            ...noveltyTypes.map((type) => mk({ sportsMarketType: `game_1_${type}`, question: `Game 1: ${type}` })),
        ];
        const tabs = getSportMarketTabs(markets, blueTeam, redTeam);
        const allSectionTypes = tabs.flatMap((t) => t.sections.map((s) => s.sportsMarketType));

        // None of the novelty types render in any tab (bare or game_1_-prefixed).
        for (const type of noveltyTypes) {
            expect(allSectionTypes).not.toContain(type);
            expect(allSectionTypes).not.toContain(`game_1_${type}`);
        }

        // The three Polymarket-rendered per-game types still render under the Game 1 tab.
        const game1 = tabs.find((t) => t.key === 'game-1');
        expect(game1).toBeDefined();
        const game1Types = game1!.sections.map((s) => s.sportsMarketType);
        expect(game1Types).toContain('game_1_first_blood_game');
        expect(game1Types).toContain('game_1_kill_over_under_game');
        expect(game1Types).toContain('game_1_lol_odd_even_total_kills');
    });

    it('also drops the bare (non-prefixed) novelty types', () => {
        const markets = noveltyTypes.map((type) => mk({ sportsMarketType: type, question: 'Game 1: novelty' }));
        const tabs = getSportMarketTabs(markets, blueTeam, redTeam);
        const allSectionTypes = tabs.flatMap((t) => t.sections.map((s) => s.sportsMarketType));
        for (const type of noveltyTypes) {
            expect(allSectionTypes).not.toContain(type);
        }
    });
});

/** Read the human text out of a section title, whether it's a raw string or a compiled <Trans>. */
function titleText(node: React.ReactNode): string {
    if (node === null || node === undefined || typeof node !== 'object') return String(node ?? '');
    const props = (node as { props?: Record<string, unknown> }).props;
    if (props) {
        if (typeof props.message === 'string') return props.message;
        if (typeof props.children === 'string') return props.children;
    }
    return JSON.stringify((node as { key?: unknown }).key ?? node);
}

describe('getSportMarketTabs — line-agnostic title for mergeByLine sections', () => {
    const blueTeam: SportTeam = { name: 'T1', abbreviation: 't1', color: '#E2012D' };
    const redTeam: SportTeam = { name: 'GenG', abbreviation: 'geng', color: '#AA824F' };

    it('uses the catalog title ("Kill Totals") for a multi-line kill-totals section, not the embedded line', () => {
        // Each market's groupItemTitle carries a different line number, like the sport-detail API returns.
        const markets = [21.5, 24.5, 27.5, 30.5, 33.5, 36.5].map((line) =>
            mk({
                sportsMarketType: 'game_1_kill_over_under_game',
                slug: `game-1-kill-totals-${line}`,
                line,
                groupItemTitle: `Total Kills Over/Under ${line} in Game 1?`,
                title: `Total Kills Over/Under ${line} in Game 1?`,
            }),
        );
        const tabs = getSportMarketTabs(markets, blueTeam, redTeam);
        const section = tabs.flatMap((t) => t.sections).find((s) => s.mergeByLine);
        expect(section).toBeDefined();
        // The title must not carry any of the per-line numbers (the bug: a stale "27.5").
        expect(titleText(section!.title)).toBe('Kill Totals');
        expect(titleText(section!.title)).not.toMatch(/27\.5|30\.5/);
    });

    it('uses the generic "Totals" title for a multi-line totals section regardless of which line is first', () => {
        const buildWith = (firstLine: number) =>
            getSportMarketTabs(
                [firstLine, 208.5, 210.5].map((line) =>
                    mk({
                        sportsMarketType: 'totals',
                        slug: `totals-${line}`,
                        line,
                        groupItemTitle: `Total Points O/U ${line}`,
                        title: `Total Points O/U ${line}`,
                    }),
                ),
                blueTeam,
                redTeam,
            );
        const a = buildWith(205.5)
            .flatMap((t) => t.sections)
            .find((s) => s.mergeByLine)!;
        const b = buildWith(210.5)
            .flatMap((t) => t.sections)
            .find((s) => s.mergeByLine)!;
        expect(titleText(a.title)).toBe('Totals');
        expect(titleText(b.title)).toBe('Totals');
    });

    it('still uses the translated groupItemTitle for a single-line (non-switcher) section', () => {
        const markets = [
            mk({
                sportsMarketType: 'first_blood_game',
                slug: 'game-1-first-blood',
                line: 0,
                groupItemTitle: 'First Blood in Game 1?',
                title: 'First Blood in Game 1?',
            }),
        ];
        const section = getSportMarketTabs(markets, blueTeam, redTeam)
            .flatMap((t) => t.sections)
            .find((s) => s.sportsMarketType === 'first_blood_game')!;
        expect(section).toBeDefined();
        expect(section.mergeByLine).toBe(false);
        expect(titleText(section.title)).toBe('First Blood in Game 1?');
    });
});

describe('getSportMarketTabs — CS2 per-map rounds handicap', () => {
    const imperial: SportTeam = { name: 'Imperial', abbreviation: 'imp11', color: '#F2C200' };
    const flyQuest: SportTeam = { name: 'FlyQuest', abbreviation: 'fly', color: '#0B8A3A' };

    it('keeps both handicap directions of a map behind a line switcher, even with the same line', () => {
        // cs2-imp11-fly-2026-11-25: each map lists FlyQuest (-3.5) and Imperial (-3.5), both line -3.5.
        const markets = [
            mk({
                id: 'fly-minus',
                sportsMarketType: 'round_handicap_game_1',
                line: -3.5,
                groupItemTitle: 'Map 1 Rounds Handicap: FlyQuest (-3.5) vs Imperial (+3.5)',
                outcomes: [],
            }),
            mk({
                id: 'imp-minus',
                sportsMarketType: 'round_handicap_game_1',
                line: -3.5,
                groupItemTitle: 'Map 1 Rounds Handicap: Imperial (-3.5) vs FlyQuest (+3.5)',
                outcomes: [],
            }),
            mk({ id: 'total', sportsMarketType: 'round_over_under_game_1', line: 21.5 }),
        ];
        const mapTab = getSportMarketTabs(markets, imperial, flyQuest).find((t) => t.key === 'map-1')!;
        const handicap = mapTab.sections.find((s) => s.sportsMarketType === 'round_handicap')!;
        expect(handicap.mergeByLine).toBe(true);
        expect(handicap.markets.map((m) => m.id)).toEqual(['fly-minus', 'imp-minus']);
        expect(titleText(handicap.title)).toBe('Round Handicap');
    });
});
