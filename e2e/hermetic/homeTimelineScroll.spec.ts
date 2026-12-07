import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * Switching between home timelines keeps each timeline's scroll position.
 *
 * Next keeps the timeline the user left in a hidden `<Activity>`, and every timeline scrolls the same
 * window, so the tab links navigate with `scroll={false}` and `HomeTimelineScroll` puts the window
 * back where that timeline was left. A timeline opened for the first time starts at the top, and so
 * does one whose active tab is clicked again.
 */

const WALLET = '0x1111111111111111111111111111111111111111';
const ROW_COUNT = 40;

function perpsFeed(coin: string) {
    return Array.from({ length: ROW_COUNT }, (_, index) => ({
        tx_key: `perps-${coin}-${index}`,
        hash: `0x${coin}${index}`,
        owner: WALLET,
        wallet: WALLET,
        coin,
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        pos_before: '0',
        net_sz: '1',
        crossed: 1,
        total_sz: '1',
        avg_px: '62331',
        // The row number, so a failure shows which row was on screen.
        notional: String(1000 + index),
        leverage_setting: '10.00',
        fee: '0',
        closed_pnl: '0',
        fill_count: 1,
        order_count: 1,
        event_at: 1_700_000_000 - index,
        timestamp: String(1_700_000_000 - index),
        like_count: 0,
        is_like: false,
    }));
}

async function stubFeeds(page: Page, baseURL: string | undefined) {
    // /following/* is signed-in only; the proxy reads this cookie, the client the seeded session.
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);

    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    const feed = (result: unknown[]) => (route: Route) => route.fulfill({ json: { code: 200, data: { result } } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('**/v2/feed/following/perps*', feed(perpsFeed('BTC')));
    await page.route('**/v2/feed/following/swaps*', feed([]));
    await page.route('**/v2/feed/discover/perps*', feed(perpsFeed('ETH')));
    await page.route('**/v2/feed/discover/swaps*', feed([]));
}

const ROW = '[data-testid="perps-activity-summary"]';

/** The window scroll plus the first row on screen and where it sits: the same row at the same place. */
function readPosition(page: Page) {
    return page.evaluate((selector) => {
        const row = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
            (element) => element.offsetParent && element.getBoundingClientRect().top > 150,
        );
        return {
            scrollY: Math.round(window.scrollY),
            row: row?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
            rowTop: row ? Math.round(row.getBoundingClientRect().top) : null,
        };
    }, ROW);
}

async function scrollTimelineTo(page: Page, top: number) {
    await page.evaluate((value) => window.scrollTo({ top: value, behavior: 'instant' }), top);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(top);
    // The list renders the rows of the new range a frame later.
    await expect.poll(async () => (await readPosition(page)).row).not.toBeNull();
}

/** The visible link of a home tab or pill (the mobile header keeps a second, hidden set). */
function tab(page: Page, name: string) {
    return page.getByRole('link', { name, exact: true }).filter({ visible: true }).first();
}

/**
 * Reads the position, then leaves through a tab. Playwright may scroll the window to bring the tab
 * into view (on a phone the collapsing header moves the pills), so the tab is hovered first and the
 * position read after that: it is the one the click leaves.
 */
async function leaveThrough(page: Page, name: string, link = tab(page, name)) {
    await link.hover();
    const position = await readPosition(page);
    await link.click();
    return position;
}

/** An entry of the For you / Following menu in the phone header. */
function menuEntry(page: Page, name: string) {
    return page.getByRole('menu').first().getByText(name, { exact: true });
}

async function expectPath(page: Page, pathname: string) {
    await expect.poll(() => new URL(page.url()).pathname).toBe(pathname);
}

test.describe('home timeline scroll position', () => {
    test('is kept per timeline across For you and Following', async ({ page, baseURL }) => {
        await stubFeeds(page, baseURL);
        await page.goto('/following/trades');
        await expect(page.locator(ROW).first()).toContainText('BTC');

        await scrollTimelineTo(page, 2400);
        // A timeline opened for the first time starts at the top.
        const following = await leaveThrough(page, 'For you');
        expect(following.row).toContain('BTC');
        await expectPath(page, '/trades');
        await expect(page.locator(ROW).first()).toContainText('ETH');
        expect((await readPosition(page)).scrollY).toBe(0);

        await scrollTimelineTo(page, 1300);
        const forYou = await leaveThrough(page, 'Following');
        expect(forYou.row).toContain('ETH');
        await expectPath(page, '/following/trades');
        await expect.poll(() => readPosition(page)).toEqual(following);

        await tab(page, 'For you').click();
        await expectPath(page, '/trades');
        await expect.poll(() => readPosition(page)).toEqual(forYou);

        // Clicking the active tab goes back to the top, and that is what the timeline remembers.
        await tab(page, 'For you').click();
        await expect.poll(async () => (await readPosition(page)).scrollY).toBe(0);
        await tab(page, 'Following').click();
        await expect.poll(() => readPosition(page)).toEqual(following);
        await tab(page, 'For you').click();
        await expectPath(page, '/trades');
        await expect.poll(async () => (await readPosition(page)).scrollY).toBe(0);
    });

    test('is kept across the pills of one tab and survives back/forward', async ({ page, baseURL }) => {
        await stubFeeds(page, baseURL);
        await page.goto('/following/trades');
        await expect(page.locator(ROW).first()).toContainText('BTC');

        await scrollTimelineTo(page, 2400);
        const trades = await leaveThrough(page, 'Predictions');
        await expectPath(page, '/following/predictions');
        expect((await readPosition(page)).scrollY).toBe(0);

        await tab(page, 'Trades').click();
        await expectPath(page, '/following/trades');
        await expect.poll(() => readPosition(page)).toEqual(trades);

        await page.goBack();
        await expectPath(page, '/following/predictions');
        await page.goForward();
        await expectPath(page, '/following/trades');
        await expect.poll(() => readPosition(page)).toEqual(trades);
    });

    test('follows the row the reader left when the content above it changed', async ({ page, baseURL }) => {
        await stubFeeds(page, baseURL);
        await page.goto('/following/trades');
        await expect(page.locator(ROW).first()).toContainText('BTC');

        await scrollTimelineTo(page, 2400);
        const trades = await leaveThrough(page, 'Predictions');
        await expectPath(page, '/following/predictions');
        // Stands in for what really moves while a timeline is away: the "Show N posts" bar, a banner.
        await page.evaluate(() => {
            const spacer = document.createElement('div');
            spacer.style.height = '80px';
            document.querySelector('main')!.prepend(spacer);
        });

        await tab(page, 'Trades').click();
        await expectPath(page, '/following/trades');
        // The same row at the same place, 80px further down the document.
        await expect.poll(() => readPosition(page)).toEqual({ ...trades, scrollY: trades.scrollY + 80 });
    });

    test('stays at the top when it was left there', async ({ page, baseURL }) => {
        await stubFeeds(page, baseURL);
        await page.goto('/following/trades');
        await expect(page.locator(ROW).first()).toContainText('BTC');

        await tab(page, 'Predictions').click();
        await expectPath(page, '/following/predictions');
        // What appears above the list while away must stay in view, not be scrolled past.
        await page.evaluate(() => {
            const spacer = document.createElement('div');
            spacer.style.height = '80px';
            document.querySelector('main')!.prepend(spacer);
        });

        await tab(page, 'Trades').click();
        await expectPath(page, '/following/trades');
        await expect(page.locator(ROW).first()).toBeVisible();
        // Longer than a frame: the hold after a return would have moved the window by now.
        await page.waitForTimeout(500);
        expect((await readPosition(page)).scrollY).toBe(0);
    });

    test.describe('on a phone', () => {
        test.use({ viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });

        test('is kept across the pills', async ({ page, baseURL }) => {
            await stubFeeds(page, baseURL);
            await page.goto('/following/trades');
            await expect(page.locator(ROW).first()).toContainText('BTC');
            // The unstubbed backend raises error toasts, which cover the pills on a screen this narrow.
            await page.addStyleTag({ content: '[data-snackbar-container] { display: none !important; }' });

            await scrollTimelineTo(page, 2400);
            const trades = await leaveThrough(page, 'Predictions');
            await expectPath(page, '/following/predictions');
            expect((await readPosition(page)).scrollY).toBe(0);

            await tab(page, 'Trades').click();
            await expectPath(page, '/following/trades');
            await expect.poll(() => readPosition(page)).toEqual(trades);
        });

        test('is kept across the For you / Following menu of the header', async ({ page, baseURL }) => {
            await stubFeeds(page, baseURL);
            await page.goto('/following/trades');
            await expect(page.locator(ROW).first()).toContainText('BTC');
            await page.addStyleTag({ content: '[data-snackbar-container] { display: none !important; }' });

            await scrollTimelineTo(page, 2400);
            // Scrolling up brings the collapsed header, and the menu in it, back.
            await scrollTimelineTo(page, 2300);
            await page.getByRole('button', { name: 'Following', exact: true }).click();
            const following = await leaveThrough(page, 'For you', menuEntry(page, 'For you'));
            await expectPath(page, '/trades');
            await expect(page.locator(ROW).first()).toContainText('ETH');
            expect((await readPosition(page)).scrollY).toBe(0);

            // The sheet can still be open after the navigation; start from a closed one either way.
            await page.keyboard.press('Escape');
            await expect(page.getByRole('menu').first()).toBeHidden();
            await page.getByRole('button', { name: 'For you', exact: true }).click();
            // The Next dev badge covers this entry on a screen this narrow, so the click is dispatched.
            await menuEntry(page, 'Following').dispatchEvent('click');
            await expectPath(page, '/following/trades');
            await expect.poll(() => readPosition(page)).toEqual(following);
        });
    });
});
