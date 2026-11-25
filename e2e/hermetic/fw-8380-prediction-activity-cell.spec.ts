import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8380: the slimmed Prediction activity cell. The action reads as one sentence with the
 * outcome inline ("Bought $500.20 Yes at 50¢"); the market card keeps the title, the meta line
 * (end time / NEW, or the settled result) and priced buy buttons, without the shares pill,
 * the two-color rate bar or the volume.
 */

const WALLET = '0x1111111111111111111111111111111111111111';
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NOW_SECONDS = Math.floor(Date.now() / 1000);

function bet(overrides: Record<string, unknown>) {
    return {
        owner: WALLET,
        wallet: WALLET,
        proxyWallet: WALLET,
        platform: 'polymarket',
        timestamp: NOW_SECONDS - 3600,
        side: 'buy',
        price: '0.5',
        size: '1000.4',
        usdcSize: '500.2',
        image: IMAGE,
        icon: IMAGE,
        volume: '123456789',
        conditionOutcomes: ['Yes', 'No'],
        conditionOutcomePrices: ['0.899', '0.101'],
        umaResolutionStatus: 'activated',
        ...overrides,
    };
}

const OPEN_MARKET_START = new Date(Date.now() - 2 * 3600 * 1000).toISOString();

const BETS_FEED = [
    bet({
        transactionHash: '0xopen',
        title: 'Israel military action against Iraq before November?',
        slug: 'israel-iraq',
        topicId: 'israel-iraq',
        outcome: 'Yes',
        outcomeIndex: 0,
        endDate: new Date(Date.now() + 40 * 24 * 3600 * 1000).toISOString(),
        rawData: { slug: 'israel-iraq', startDate: OPEN_MARKET_START },
    }),
    bet({
        transactionHash: '0xsettled',
        side: 'sell',
        title: 'Will it rain in Paris tomorrow?',
        slug: 'rain-paris',
        topicId: 'rain-paris',
        outcome: 'No',
        outcomeIndex: 1,
        conditionOutcomePrices: ['1', '0'],
        umaResolutionStatus: 'resolved',
        rawData: { slug: 'rain-paris' },
    }),
];

async function stubBetsFeed(page: Page, baseURL: string | undefined) {
    // /following/* is signed-in only; the proxy reads this cookie, the client the seeded session.
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);

    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('**/v2/feed/following/bets', (route) =>
        route.fulfill({ json: { code: 200, data: { result: BETS_FEED } } }),
    );
}

const normalize = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

test.use({ viewport: { width: 1280, height: 1600 } });

test('prediction activity cells use the slim layout', async ({ page, baseURL }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await stubBetsFeed(page, baseURL);
    await page.goto('/following/predictions');

    const open = page.locator('div.border-b', { hasText: 'Israel military action' }).first();
    const settled = page.locator('div.border-b', { hasText: 'Will it rain in Paris' }).first();
    await expect(open).toBeVisible({ timeout: 60_000 });
    await expect(settled).toBeVisible();

    await expect(open).toContainText('NEW');
    const openText = normalize(await open.textContent());
    expect(openText).toContain('Bought$500.2 Yes at 50¢');
    expect(openText).toContain('NEW');
    expect(openText).toContain('Yes 89.9¢');
    expect(openText).toContain('No 10.1¢');
    expect(openText).not.toContain('shares');
    expect(openText).not.toMatch(/\$123|Vol/);

    const settledText = normalize(await settled.textContent());
    expect(settledText).toContain('Sold$500.2 No at 50¢');
    expect(settledText).toContain('Ended: Yes won');
    expect(await settled.getByRole('button', { name: /¢$/ }).count()).toBe(0);

    expect(pageErrors, `client pageerror(s):\n${pageErrors.join('\n')}`).toHaveLength(0);

    await page.screenshot({ path: '.ff-task/FW-8380/verification/prediction-feed.png', fullPage: true });
});
