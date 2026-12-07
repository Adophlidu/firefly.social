import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * Leaving a search results page and coming back keeps the list and where the reader was.
 *
 * Next keeps the results page in a hidden `<Activity>` while another page is on screen, and the
 * navigation hooks of that hidden page follow the address bar. The page reads the search through
 * `useSearchResultState`, which holds it still while hidden; read live, the hidden page would lose
 * its search, drop the list and build a new one at the top on the way back. Each search tab is a page
 * of its own, so this also applies between two tabs.
 */

const ROW_COUNT = 40;

function identities(keyword: string) {
    return Array.from({ length: ROW_COUNT }, (_, index) => ({
        farcaster: [
            {
                platform: 'farcaster',
                platform_id: String(9000 + index),
                handle: `${keyword}-user-${index}`,
                name: `${keyword} user ${index}`,
                hit: true,
                score: ROW_COUNT - index,
            },
        ],
    }));
}

async function stubSearch(page: Page) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    // The users search also asks Bluesky and Lens directly; only the Firefly identities are stubbed.
    await page.route(/^https:\/\/[^/]*(bsky|lens)[^/]*\//, (route) => route.abort());
    await page.route('**/v2/search/identity*', (route) => {
        // One page of results: a later page would move the rows the test compares.
        const { searchParams } = new URL(route.request().url());
        const firstPage = !searchParams.get('cursor');
        const keyword = searchParams.get('keyword') ?? '';
        return route.fulfill({
            json: { code: 200, data: { list: firstPage ? identities(keyword) : [], cursor: 0, size: 0 } },
        });
    });
}

const ROW = 'main a[href^="/profile/farcaster/"]';

/** The window scroll plus the first row on screen and where it sits. */
function readPosition(page: Page) {
    return page.evaluate((selector) => {
        const row = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
            (element) => element.offsetParent && element.getBoundingClientRect().top > 150,
        );
        return {
            scrollY: Math.round(window.scrollY),
            row: row?.getAttribute('href') ?? null,
            rowTop: row ? Math.round(row.getBoundingClientRect().top) : null,
        };
    }, ROW);
}

function searchBox(page: Page) {
    return page.getByRole('searchbox').filter({ visible: true }).first();
}

function exploreLink(page: Page) {
    return page.getByRole('link', { name: 'Explore', exact: true }).filter({ visible: true }).first();
}

function firstUser(page: Page, keyword: string) {
    return page.getByText(`@${keyword}-user-0`, { exact: true }).filter({ visible: true });
}

async function expectPath(page: Page, pathname: string) {
    await expect.poll(() => new URL(page.url()).pathname).toBe(pathname);
}

/**
 * Opens the users results for a keyword from the search box, so the results load in the browser,
 * where the stubs apply; a results URL opened directly is searched on the server first.
 */
async function searchUsers(page: Page, keyword: string) {
    // Typed before hydration, the keyword is dropped; retry until the search takes.
    await expect(async () => {
        await searchBox(page).fill(keyword);
        await searchBox(page).press('Enter');
        await expect.poll(() => new URL(page.url()).searchParams.get('q'), { timeout: 3000 }).toBe(keyword);
    }).toPass();
    await page.getByRole('link', { name: 'Users', exact: true }).filter({ visible: true }).first().click();
    await expectPath(page, '/search/users');
    await expect(firstUser(page, keyword)).toBeVisible();
}

test.describe('search results scroll position', () => {
    test('is kept after opening another page and going back', async ({ page }) => {
        await stubSearch(page);
        await page.goto('/explore');
        await searchUsers(page, 'firefly');

        await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
        await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(1200);
        await expect.poll(async () => (await readPosition(page)).row).not.toBeNull();
        const left = await readPosition(page);

        // Any other page will do: the results page is hidden, not unmounted.
        await exploreLink(page).click();
        await expect.poll(() => new URL(page.url()).pathname).not.toBe('/search/users');
        // Long enough for the hidden results page to render against the new address.
        await page.waitForTimeout(1500);

        await page.goBack();
        await expectPath(page, '/search/users');
        await expect.poll(() => readPosition(page)).toEqual(left);
    });

    test('is kept after switching to another search tab and going back', async ({ page }) => {
        await stubSearch(page);
        await page.goto('/explore');
        await searchUsers(page, 'firefly');

        await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
        await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(1200);
        await expect.poll(async () => (await readPosition(page)).row).not.toBeNull();
        const left = await readPosition(page);

        // Still under /search, but another results page.
        await page.getByRole('link', { name: 'Tokens', exact: true }).filter({ visible: true }).first().click();
        await expectPath(page, '/search/tokens');
        // Long enough for the hidden results page to render against the new address.
        await page.waitForTimeout(1500);

        await page.goBack();
        await expectPath(page, '/search/users');
        await expect.poll(() => readPosition(page)).toEqual(left);
    });

    test('shows the new keyword when a search starts from another page', async ({ page }) => {
        await stubSearch(page);
        await page.goto('/explore');
        await searchUsers(page, 'firefly');

        await exploreLink(page).click();
        await expect.poll(() => new URL(page.url()).pathname).not.toBe('/search/users');

        // The hidden results page is shown again, with a keyword it has not rendered before.
        await searchUsers(page, 'mask');
        await expect(firstUser(page, 'firefly')).toHaveCount(0);
    });
});
