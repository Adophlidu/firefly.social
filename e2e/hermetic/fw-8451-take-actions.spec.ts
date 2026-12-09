import { type Locator, type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    LONG_EVENT_SLUG,
    polymarketEventResponse,
    PREDICTION_TAKE_POST_CONTENT,
    PREDICTION_TAKE_POST_ID,
    predictionTakePost,
    TAKE_POST_CONTENT,
    TAKE_POST_ID,
    takePost,
} from './server-mock/fixtures.mjs';
import { requireServerMock, requireTakes } from './takes';

/**
 * Signed-in Take cards across Home Feed (Perps + Prediction), Prediction event Takes tab,
 * and Take detail page must expose the exact same four actions (Comment, Like, Send a tip, Share)
 * with no header More menu, no Bookmark (including on the quoted Polymarket market card),
 * and no Repost.
 */

const SHOTS = '.ff-task/FW-8451/verification';

const PERPS_UNIVERSE = [
    { szDecimals: 5, name: 'BTC', maxLeverage: 40, marginTableId: 56 },
    { szDecimals: 4, name: 'ETH', maxLeverage: 25, marginTableId: 55 },
];
const ASSET_CTX = {
    funding: '0.0000125',
    openInterest: '35604.99',
    prevDayPx: '2223.0',
    dayNtlVlm: '3470000000',
    premium: '0',
    oraclePx: '2463.0',
    markPx: '2463.0',
    midPx: '2463.0',
    impactPxs: ['2462.9', '2463.1'],
    dayBaseVlm: '53088.4',
};

function hyperliquidInfo(body: { type?: string }) {
    switch (body.type) {
        case 'allPerpMetas':
            return [{ universe: PERPS_UNIVERSE, marginTables: [], collateralToken: 0 }];
        case 'metaAndAssetCtxs':
            return [{ universe: PERPS_UNIVERSE, marginTables: [] }, [ASSET_CTX, ASSET_CTX]];
        case 'clearinghouseState':
            return { assetPositions: [] };
        case 'candleSnapshot':
            return [];
        default:
            return null;
    }
}

async function stubBackend(page: Page, posts: unknown[]) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

    await page.route('**/v1/polymarket/event/detail**', (route) => {
        const slug = new URL(route.request().url()).searchParams.get('slug');
        const body = polymarketEventResponse(slug);
        return body ? route.fulfill({ json: body }) : notStubbed(route);
    });
    await page.route('https://api.hyperliquid.xyz/info', (route) =>
        route.fulfill({ json: hyperliquidInfo(route.request().postDataJSON() ?? {}) }),
    );
    await page.route('https://api.lens.xyz/graphql', (route) => {
        const body = route.request().postDataJSON() as { operationName?: string; variables?: unknown };
        const serialized = JSON.stringify(body.variables ?? {});
        if (body.operationName === 'FireflyLensPosts') {
            return route.fulfill({
                json: { data: { posts: { items: posts, pageInfo: { next: null, prev: null } } } },
            });
        }
        if (body.operationName === 'FireflyLensPost') {
            const post = serialized.includes(PREDICTION_TAKE_POST_ID)
                ? predictionTakePost()
                : serialized.includes(TAKE_POST_ID)
                  ? takePost()
                  : null;
            if (post) return route.fulfill({ json: { data: { value: post } } });
        }
        if (body.operationName === 'FireflyLensPostReferences') {
            return route.fulfill({
                json: { data: { postReferences: { items: [], pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
}

function collectPageErrors(page: Page) {
    const errors: string[] = [];
    page.on('pageerror', (error) => {
        if (!error.message.includes('not stubbed in the hermetic suite')) errors.push(error.message);
    });
    return errors;
}

async function buttonAriaLabels(scope: Locator): Promise<string[]> {
    return scope.evaluate((root) =>
        Array.from(root.querySelectorAll('[aria-label]')).map((node) => node.getAttribute('aria-label') ?? ''),
    );
}

const EXPECTED_FEED_ACTIONS = ['Comment', 'Like, 1', 'Send a tip', 'Share'];
const EXPECTED_DETAIL_ACTIONS = ['Comment', 'Like', 'Send a tip', 'Share'];

test.use({ viewport: { width: 1280, height: 1800 } });
test.beforeEach(requireTakes);

test('Feed Perps and Prediction Take cards expose the exact same four actions without More or Bookmark', async ({
    page,
}) => {
    const errors = collectPageErrors(page);
    await stubBackend(page, [takePost(), predictionTakePost()]);

    await page.goto('/takes');

    const perpsCell = page.locator('article[data-href]', { hasText: TAKE_POST_CONTENT });
    const predictionCell = page.locator('article[data-href]', { hasText: PREDICTION_TAKE_POST_CONTENT });

    await expect(perpsCell.getByTestId('take-card-perps-market')).toBeVisible({ timeout: 30_000 });
    await expect(predictionCell.getByTestId('take-card-polymarket-market')).toBeVisible({ timeout: 30_000 });
    await expect(perpsCell.getByRole('button', { name: 'Share', exact: true })).toBeVisible();
    await expect(predictionCell.getByRole('button', { name: 'Share', exact: true })).toBeVisible();

    expect(await buttonAriaLabels(perpsCell)).toEqual(EXPECTED_FEED_ACTIONS);
    expect(await buttonAriaLabels(predictionCell)).toEqual(EXPECTED_FEED_ACTIONS);

    await page.screenshot({ path: `${SHOTS}/01-feed-takes.png`, fullPage: true });
    expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
});

test.describe('Prediction surface and Take detail page', () => {
    test.beforeEach(requireServerMock);

    test('Prediction event Takes tab exposes the same four actions without More or Bookmark', async ({ page }) => {
        const errors = collectPageErrors(page);
        await stubBackend(page, [predictionTakePost()]);

        const response = await page.goto(`/polymarket/event/${LONG_EVENT_SLUG}`);
        expect(response?.status()).toBe(200);

        const tab = page.getByRole('button', { name: 'Takes', exact: true });
        await expect(tab).toBeVisible({ timeout: 30_000 });
        await tab.click();

        const takeCell = page.locator('article[data-href]', { hasText: PREDICTION_TAKE_POST_CONTENT });
        await expect(takeCell).toBeVisible({ timeout: 30_000 });
        await expect(takeCell.getByRole('button', { name: 'Share', exact: true })).toBeVisible();

        expect(await buttonAriaLabels(takeCell)).toEqual(EXPECTED_FEED_ACTIONS);

        await page.screenshot({ path: `${SHOTS}/02-prediction-takes-tab.png`, fullPage: true });
        expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
    });

    test('Prediction Take detail page exposes only Comment, Like, Send a tip, Share without More, Bookmark, or Repost', async ({
        page,
    }) => {
        const errors = collectPageErrors(page);
        await stubBackend(page, []);

        const response = await page.goto(`/post/lens/${PREDICTION_TAKE_POST_ID}`);
        expect(response?.status()).toBe(200);

        const detailArticle = page.locator('article').filter({ hasText: PREDICTION_TAKE_POST_CONTENT }).first();
        await expect(detailArticle.getByText(PREDICTION_TAKE_POST_CONTENT, { exact: true })).toBeVisible({
            timeout: 30_000,
        });
        await expect(detailArticle.getByTestId('take-card-polymarket-market')).toBeVisible({ timeout: 30_000 });

        const shareButton = detailArticle.getByRole('button', { name: 'Share', exact: true });
        await expect(shareButton).toBeVisible();

        // Detail page header may optionally include Ask Firefly AI; verify the core actions and forbidden buttons.
        const labels = (await buttonAriaLabels(detailArticle)).filter((label) => label !== 'Ask Firefly AI');
        expect(labels).toEqual(EXPECTED_DETAIL_ACTIONS);
        await expect(detailArticle.locator('[aria-label="More"]')).toHaveCount(0);
        await expect(detailArticle.locator('[aria-label="Bookmark"]')).toHaveCount(0);
        await expect(detailArticle.locator('[aria-label="Repost"]')).toHaveCount(0);

        await shareButton.click();
        await expect(page.getByText('Copy link')).toBeVisible({ timeout: 10_000 });

        await page.screenshot({ path: `${SHOTS}/03-take-detail-prediction.png`, fullPage: true });
        expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
    });
});
