import { type Locator, type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8380: the comment ("Share your take") entry on the Prediction, Perps and Swap activity cells.
 * Clicking it opens the composer titled "New Take" with the trade's LTP-1 context attached. The
 * Prediction cell first resolves its Polymarket event by slug (stubbed here). Nothing is published:
 * the composer is closed again. Needs NEXT_PUBLIC_TRADING_COMMENTS enabled on the dev server; the
 * test skips when the entry is not rendered.
 */

const WALLET = '0x1111111111111111111111111111111111111111';
const TX = `0x${'1'.repeat(64)}`;
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NOW_SECONDS = Math.floor(Date.now() / 1000);
const EVENT_SLUG = 'israel-iraq';
const CONDITION_ID = `0x${'c'.repeat(64)}`;
const TITLE = 'Israel military action against Iraq before November?';

const BETS_FEED = [
    {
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
        transactionHash: TX,
        conditionId: CONDITION_ID,
        asset: '1',
        title: TITLE,
        slug: EVENT_SLUG,
        topicId: EVENT_SLUG,
        outcome: 'Yes',
        outcomeIndex: 0,
        endDate: new Date(Date.now() + 40 * 24 * 3600 * 1000).toISOString(),
        rawData: { slug: EVENT_SLUG, startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
    },
];

const PERPS_FEED = [
    {
        tx_key: TX,
        hash: TX,
        owner: WALLET,
        wallet: WALLET,
        coin: 'BTC',
        asset: '0',
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        pos_before: '0',
        net_sz: '1',
        crossed: 1,
        total_sz: '1',
        avg_px: '62331',
        notional: '500.2',
        leverage_setting: '10.00',
        fee: '0.1',
        fee_token: 'USDC',
        closed_pnl: '0',
        tids: ['639964898189202'],
        oids: ['595226986632'],
        fill_count: 1,
        order_count: 1,
        event_at: NOW_SECONDS - 3600,
        timestamp: String(NOW_SECONDS - 3600),
        like_count: 0,
        is_like: false,
    },
];

function token(symbol: string, address: string) {
    return {
        address,
        symbol,
        name: symbol,
        logo: IMAGE,
        amount_str: '200080000',
        amount_num: '200.08',
        amount_usd: '500.2',
        decimal: 6,
        price: '2.5',
        history_price: '2.5',
        price_change_24h: '0',
    };
}

const SWAPS_FEED = [
    {
        owner: WALLET,
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: TX,
        router_address: '0x2222222222222222222222222222222222222222',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: String(NOW_SECONDS - 3600),
        block_number: '1',
        from_token: token('MASK', '0x69af81e73a73b40adf4f3d4223cd9b1ece623074'),
        to_token: token('PEPE', '0x6982508145454ce325ddbe47a25d4ec3d2311933'),
        type: 'swap',
        target_token: token('PEPE', '0x6982508145454ce325ddbe47a25d4ec3d2311933'),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        to_chain_id: 1,
    },
];

const POLYMARKET_EVENT = {
    id: '31552',
    ticker: EVENT_SLUG,
    slug: EVENT_SLUG,
    title: TITLE,
    description: '',
    startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    creationDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    endDate: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    image: IMAGE,
    icon: IMAGE,
    active: true,
    closed: false,
    archived: false,
    new: true,
    volume: 1000,
    markets: [
        {
            id: '1',
            question: TITLE,
            conditionId: CONDITION_ID,
            slug: EVENT_SLUG,
            endDate: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
            startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
            image: IMAGE,
            icon: IMAGE,
            outcomes: '["Yes","No"]',
            outcomePrices: '["0.899","0.101"]',
            clobTokenIds: '["1","2"]',
            active: true,
            closed: false,
            archived: false,
            volume: '1000',
            umaResolutionStatuses: '[]',
            version: 'v1',
        },
    ],
};

async function stubFeeds(page: Page, baseURL: string | undefined) {
    // /following/* is signed-in only; the proxy reads this cookie, the client the seeded session.
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);

    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    // Nothing may reach Lens: the test never publishes.
    await page.route('https://api.lens.xyz/**', notStubbed);
    await page.route('**/v2/feed/following/bets', (route) =>
        route.fulfill({ json: { code: 200, data: { result: BETS_FEED } } }),
    );
    await page.route('**/v2/feed/following/perps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: PERPS_FEED } } }),
    );
    await page.route('**/v2/feed/following/swaps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: SWAPS_FEED } } }),
    );
    await page.route('**/v1/polymarket/event/detail**', (route) =>
        route.fulfill({ json: { code: 0, data: POLYMARKET_EVENT } }),
    );
}

const TAKE_BUTTON = { name: 'Share your take' } as const;

/**
 * Opens the composer from the cell's Take entry, checks its title and that the bottom row has no
 * channel chip (a Take never publishes into a club), then closes it without posting.
 */
async function expectNewTakeComposer(page: Page, cell: Locator, screenshotPath?: string) {
    await cell.getByRole('button', TAKE_BUTTON).click();
    // The headlessui dialog root has no box of its own; its title is what is visible.
    const dialog = page.getByRole('dialog');
    const title = dialog.getByText('New Take', { exact: true });
    await expect(title).toBeVisible({ timeout: 30_000 });
    await expect(dialog.getByText('Everyone can reply', { exact: true })).toBeVisible();
    if (screenshotPath) await page.screenshot({ path: screenshotPath });
    await expect(dialog.getByText('#Home', { exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(title).toBeHidden();
}

// Tall enough for the virtual lists to mount every row at once.
test.use({ viewport: { width: 1280, height: 2000 } });

test('the trade cells open the New Take composer from their comment entry', async ({ page, baseURL }) => {
    test.setTimeout(180_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await stubFeeds(page, baseURL);

    // Shared modals live in a lazy chunk; wait for it before clicking a modal opener.
    const modalsChunk = page.waitForResponse((response) => response.url().includes('apps_web_src_modals_'), {
        timeout: 120_000,
    });
    await page.goto('/following/predictions');
    await modalsChunk.catch(() => undefined);

    const prediction = page.locator('div.border-b', { hasText: TITLE }).first();
    await expect(prediction).toBeVisible({ timeout: 60_000 });
    test.skip(!(await prediction.getByRole('button', TAKE_BUTTON).count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS');
    await prediction.screenshot({ path: '.ff-task/FW-8380/verification/take-button-prediction.png' });
    await expectNewTakeComposer(page, prediction, '.ff-task/FW-8380/verification/new-take-composer.png');

    await page.goto('/following/trades');
    const perps = page.locator('article', { has: page.getByTestId('perps-activity-summary') }).first();
    const swap = page.locator('article', { has: page.getByTestId('swap-activity-summary') }).first();
    await expect(perps).toBeVisible({ timeout: 60_000 });
    await expect(swap).toBeVisible();
    await perps.screenshot({ path: '.ff-task/FW-8380/verification/take-button-perps.png' });
    await swap.screenshot({ path: '.ff-task/FW-8380/verification/take-button-swap.png' });
    await expectNewTakeComposer(page, perps);
    await expectNewTakeComposer(page, swap);

    // The composer replaced the row navigation: still on the feed.
    await expect(page).toHaveURL(/\/following\/trades$/);
    expect(pageErrors, `client pageerror(s):\n${pageErrors.join('\n')}`).toHaveLength(0);
});
