import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { afterEach, expect, it, vi } from 'vitest';

import {
    getPolymarketActivityTimelineByAddress,
    getPolymarketUserActivity,
} from '#/providers/firefly/prediction/getPolymarketUserActivity.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { getProfile } from '#/providers/firefly/prediction/getProfile.js';

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: vi.fn() },
}));

vi.mock('#/providers/firefly/prediction/getProfile.js', () => ({
    getProfile: vi.fn(),
}));

const OWNER = '0x99cd2357f97e3c4023f1c23a6c8572a1aa19ce31';
const PROXY = '0x0dacd48153c7b216668f1e70fc8461edded38ed9';

function tradeItem(overrides: Record<string, unknown> = {}) {
    return {
        proxyWallet: PROXY,
        timestamp: 1795487369,
        transactionHash: '0xeccbcece1fb47a3219bf4dfe8698c94f10d500435ab8e03ba5e18caddfbdbe7a',
        type: 'trade',
        trade: {
            side: 'buy',
            conditionId: '0xf953da23adb7e972e95c302836b2993fe8027f8e5d419ab82651b849931a0b92',
            size: '86230770',
            usdcSize: '34992010',
            price: '0.3899999965',
            asset: '61103104939004286863509411220242513783789340081930256175941099247252342493752',
            outcome: 'Lynn Vision',
            outcomeIndex: 1,
            title: 'Counter-Strike: 9z vs Lynn Vision (BO1) - PGL Major Singapore Stage 1',
            slug: 'cs2-9z-lvg-2026-11-24',
            icon: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/counter-strike.png',
            eventSlug: 'cs2-9z-lvg-2026-11-24',
            ...overrides,
        },
    };
}

function mockFetch(result: unknown[], cursor?: string | null) {
    vi.mocked(fireflySessionHolder.fetch).mockResolvedValue({ code: 0, data: { result, cursor } });
}

/** Responses for consecutive page requests, in order. */
function mockFetchSequence(pages: Array<{ result: unknown[]; cursor?: string | null }>) {
    for (const page of pages) {
        vi.mocked(fireflySessionHolder.fetch).mockResolvedValueOnce({ code: 0, data: page });
    }
}

afterEach(() => {
    vi.resetAllMocks();
});

it('keeps only trade items and maps them onto the BetsActivity shape', async () => {
    mockFetch([
        tradeItem(),
        { proxyWallet: PROXY, timestamp: 1, transactionHash: '0x1', type: 'deposit' },
        { proxyWallet: PROXY, timestamp: 2, transactionHash: '0x2', type: 'trade' }, // no trade payload
    ]);

    const page = await getPolymarketUserActivity({ owner: OWNER, proxyWallet: PROXY });

    expect(page.data).toHaveLength(1);
    const activity = page.data[0];
    expect(activity.platform).toBe(PredictionPlatform.Polymarket);
    expect(activity.owner).toBe(OWNER);
    expect(activity.proxyWallet).toBe(PROXY);
    expect(activity.topicId).toBe('cs2-9z-lvg-2026-11-24');
    expect(activity.image).toBe('https://polymarket-upload.s3.us-east-2.amazonaws.com/counter-strike.png');
    expect(activity.outcome).toBe('Lynn Vision');
    expect(activity.side).toBe('buy');
    // 6-decimal integer strings become the decimal strings the list renders.
    expect(activity.size).toBe('86.23077');
    expect(activity.usdcSize).toBe('34.99201');
});

it('queries by proxy wallet with cursor and locale, and forwards the response cursor', async () => {
    // A full page of trades stops after one request.
    mockFetch(
        Array.from({ length: 20 }, () => tradeItem()),
        'pa2:2717707df3723e9442cb29582b53c8ab',
    );

    const page = await getPolymarketUserActivity({
        owner: OWNER,
        proxyWallet: PROXY,
        indicator: createIndicator(undefined, 'pa2:previous'),
        locale: Locale.zhHans,
    });

    expect(fireflySessionHolder.fetch).toHaveBeenCalledTimes(1);
    const url = String(vi.mocked(fireflySessionHolder.fetch).mock.calls[0][0]);
    expect(url).toContain('/v2/polymarket/user/activity');
    expect(url).toContain('proxy_wallet=0x0dacd48153c7b216668f1e70fc8461edded38ed9');
    expect(url).toContain('cursor=pa2%3Aprevious');
    expect(url).toContain('locale=zh');
    expect(page.data).toHaveLength(20);
    expect(page.nextIndicator?.id).toBe('pa2:2717707df3723e9442cb29582b53c8ab');
});

it('ends the list when the response has no cursor', async () => {
    mockFetch([tradeItem()], null);

    const page = await getPolymarketUserActivity({ owner: OWNER, proxyWallet: PROXY });

    expect(page.nextIndicator).toBeUndefined();
});

it('carries the viewer engagement state through once the backend enriches the endpoint', async () => {
    vi.mocked(fireflySessionHolder.fetch).mockResolvedValue({
        code: 0,
        data: { result: [{ ...tradeItem(), is_like: true, like_count: 3, has_bookmarked: true }], cursor: null },
    });

    const page = await getPolymarketUserActivity({ owner: OWNER, proxyWallet: PROXY });

    expect(page.data[0].isLiked).toBe(true);
    expect(page.data[0].likeCount).toBe(3);
    expect(page.data[0].hasBookmarked).toBe(true);
});

it('keeps fetching past fund-flow-only pages so the list never looks falsely empty', async () => {
    // First page holds only deposits/claims; the trades sit one page deeper.
    mockFetchSequence([
        { result: [{ type: 'deposit' }, { type: 'claim' }], cursor: 'pa2:page1' },
        { result: [tradeItem()], cursor: null },
    ]);

    const page = await getPolymarketUserActivity({ owner: OWNER, proxyWallet: PROXY });

    expect(fireflySessionHolder.fetch).toHaveBeenCalledTimes(2);
    const secondUrl = String(vi.mocked(fireflySessionHolder.fetch).mock.calls[1][0]);
    expect(secondUrl).toContain('cursor=pa2%3Apage1');
    expect(page.data).toHaveLength(1);
    expect(page.nextIndicator).toBeUndefined();
});

it('caps the page hunt so a fund-flow-heavy account cannot loop the API', async () => {
    // Every page yields a single trade and another cursor; the loop must stop at the cap.
    mockFetch(
        Array.from({ length: 1 }, () => tradeItem()),
        'pa2:endless',
    );

    const page = await getPolymarketUserActivity({ owner: OWNER, proxyWallet: PROXY });

    expect(fireflySessionHolder.fetch).toHaveBeenCalledTimes(5);
    expect(page.data).toHaveLength(5);
    expect(page.nextIndicator?.id).toBe('pa2:endless');
});

it('resolves the proxy from the EOA before querying, and stays empty without one', async () => {
    vi.mocked(getProfile).mockResolvedValue({ proxy: PROXY } as Awaited<ReturnType<typeof getProfile>>);
    mockFetch([tradeItem()]);

    await getPolymarketActivityTimelineByAddress({ address: OWNER });

    expect(getProfile).toHaveBeenCalledWith(OWNER);
    expect(fireflySessionHolder.fetch).toHaveBeenCalledTimes(1);

    vi.mocked(getProfile).mockResolvedValue({ proxy: '' } as Awaited<ReturnType<typeof getProfile>>);
    const page = await getPolymarketActivityTimelineByAddress({ address: OWNER });
    expect(page.data).toHaveLength(0);
    expect(fireflySessionHolder.fetch).toHaveBeenCalledTimes(1);
});
