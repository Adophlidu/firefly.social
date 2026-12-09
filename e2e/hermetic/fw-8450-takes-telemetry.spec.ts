import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';
import { TAKE_POST_CONTENT, TAKE_POST_ID, takePost } from './server-mock/fixtures.mjs';
import { requireTakes } from './takes';

const SHOTS = '.ff-task/FW-8450/verification';
const LENS_ACCOUNT = `0x${'e3'.repeat(20)}`;
const LENS_NAMESPACE = '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615';
const LENS_HANDLE = 'hermetic';
const TX_HASH = `0x${'a'.repeat(64)}`;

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

function fakeJwt(sub: string) {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub, act: { sub }, iat: now, exp: now + 7 * 86400 })}.sig`;
}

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

interface TelemetryRecord {
    postCreatePayloads: Array<Record<string, unknown>>;
    logpushPayloads: Array<Record<string, unknown>>;
}

interface DataLayerEvent {
    name: string;
    params: Record<string, unknown>;
}

const notStubbed = (route: Route) =>
    route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });

async function stubTakeTelemetryBackend(page: Page): Promise<TelemetryRecord> {
    const record: TelemetryRecord = { postCreatePayloads: [], logpushPayloads: [] };
    let publishedSeq = 0;

    // Keep gtag.js from draining dataLayer over the network so we can assert queued GA4 events deterministically.
    await page.route('https://www.googletagmanager.com/**', (route) =>
        route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }),
    );
    await page.route('https://www.google-analytics.com/**', (route) => route.fulfill({ status: 204, body: '' }));

    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

    await page.route(/^https:\/\/api(-dev)?\.firefly\.land\//, (route) => {
        const request = route.request();
        const pathname = new URL(request.url()).pathname;

        if (pathname.includes('/v2/lens_account/account')) {
            const token = fakeJwt(LENS_ACCOUNT);
            return route.fulfill({
                json: {
                    code: 200,
                    data: [
                        {
                            status: 'success',
                            lens_account: LENS_ACCOUNT,
                            lens_access_token: token,
                            lens_id_token: token,
                            lens_refresh_token: token,
                            lens_name: LENS_HANDLE,
                        },
                    ],
                },
            });
        }
        if (pathname === '/v1/report/post/post_create' && request.method() === 'POST') {
            record.postCreatePayloads.push(request.postDataJSON() as Record<string, unknown>);
            return route.fulfill({ json: { code: 0, data: 'success' } });
        }
        if (pathname === '/api/logpush' && request.method() === 'POST') {
            record.logpushPayloads.push(request.postDataJSON() as Record<string, unknown>);
            return route.fulfill({ json: { code: 0, data: {} } });
        }
        if (pathname === '/v1/accountConnection') {
            return route.fulfill({ json: { code: 200, data: { connections: [] } } });
        }
        if (pathname === '/v1/ai/quota') {
            return route.fulfill({ json: { code: 0, data: { remaining: 0, total: 0 } } });
        }
        if (pathname.includes('/v2/wallet/profileinfo/list')) {
            return route.fulfill({ json: { code: 0, data: [] } });
        }
        return route.fallback();
    });

    await page.route('https://api.hyperliquid.xyz/info', (route) =>
        route.fulfill({ json: hyperliquidInfo((route.request().postDataJSON() as { type?: string } | null) ?? {}) }),
    );

    await page.route(/grove\.storage/, (route) => {
        if (route.request().url().includes('/status/')) {
            return route.fulfill({
                json: { status: 'done', storage_key: 'hermetic-take-key', progress: 100 },
            });
        }
        return route.fulfill({
            json: [
                {
                    storage_key: 'hermetic-take-key',
                    uri: 'lens://hermetic-take-key',
                    gateway_url: 'https://api.grove.storage/hermetic-take-key',
                },
            ],
        });
    });

    await page.route('https://api.lens.xyz/graphql', (route) => {
        const body = route.request().postDataJSON() as { operationName?: string };
        const empty = { items: [], pageInfo: { next: null, prev: null } };

        switch (body.operationName) {
            case 'Me':
                return route.fulfill({
                    json: {
                        data: {
                            me: { loggedInAs: { __typename: 'AccountManaged', account: { address: LENS_ACCOUNT } } },
                        },
                    },
                });
            case 'FireflyLensAccount':
                return route.fulfill({
                    json: {
                        data: {
                            account: {
                                address: LENS_ACCOUNT,
                                owner: LENS_ACCOUNT,
                                username: {
                                    localName: LENS_HANDLE,
                                    namespace: LENS_NAMESPACE,
                                    value: `lens/${LENS_HANDLE}`,
                                },
                                metadata: { name: 'Hermetic', bio: null, picture: null, attributes: [] },
                                operations: null,
                                hasSubscribed: false,
                            },
                        },
                    },
                });
            case 'FireflyLensPosts':
                return route.fulfill({
                    json: { data: { posts: { items: [takePost()], pageInfo: { next: null, prev: null } } } },
                });
            case 'FireflyLensPostReferences':
                return route.fulfill({ json: { data: { postReferences: empty } } });
            case 'FireflyLensReplyPermission':
                return route.fulfill({
                    json: {
                        data: {
                            value: {
                                operations: {
                                    canComment: { __typename: 'PostOperationValidationPassed' },
                                },
                            },
                        },
                    },
                });
            case 'FireflyLensCreatePost':
                publishedSeq += 1;
                return route.fulfill({
                    json: { data: { value: { __typename: 'PostResponse', hash: TX_HASH } } },
                });
            case 'FireflyLensTransactionStatus':
                return route.fulfill({
                    json: { data: { value: { __typename: 'FinishedTransactionStatus' } } },
                });
            case 'FireflyLensPostByTransaction':
                return route.fulfill({
                    json: {
                        data: {
                            value: { __typename: 'Post', id: `hermetic-published-take-${publishedSeq}` },
                        },
                    },
                });
            default:
                return notStubbed(route);
        }
    });

    return record;
}

async function readDataLayerEvents(page: Page): Promise<DataLayerEvent[]> {
    return page.evaluate(() => {
        const dataLayer = (window as Window & { dataLayer?: unknown[] }).dataLayer ?? [];
        const events: Array<{ name: string; params: Record<string, unknown> }> = [];
        for (const entry of dataLayer) {
            if (!entry || typeof entry !== 'object' || !('length' in entry)) continue;
            const args = Array.from(entry as ArrayLike<unknown>);
            if (args[0] === 'event' && typeof args[1] === 'string') {
                events.push({
                    name: args[1],
                    params: (args[2] as Record<string, unknown>) ?? {},
                });
            }
        }
        return events;
    });
}

function waitForModalHost(page: Page) {
    return page.waitForResponse((response) => response.url().includes('apps_web_src_modals_'), { timeout: 60_000 });
}

test.use({ viewport: { width: 1280, height: 2000 }, trace: { mode: 'retain-on-failure', snapshots: false } });
test.beforeEach(requireTakes);

test('Firefly-Lens-only Take publish, reply, and share emit backend reports and GA4 telemetry', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));

    const record = await stubTakeTelemetryBackend(page);
    const modalHost = waitForModalHost(page);
    await page.goto('/perpetuals/BTC?accountTab=comments');
    await modalHost;

    // Wait for the inline Take composer (requires Firefly Lens account hydration; no external lens-state exists).
    const inlineEditor = page.locator('[contenteditable="true"]').first();
    await expect(inlineEditor).toBeVisible({ timeout: 30_000 });
    await page.screenshot({ path: `${SHOTS}/01-takes-tab-loaded.png` });

    // 1. Publish a Take via the inline composer.
    await inlineEditor.click();
    await page.keyboard.type('Hermetic BTC take telemetry check');
    await page.getByRole('button', { name: 'Send post', exact: true }).click();

    await expect.poll(() => record.postCreatePayloads.length, { timeout: 30_000 }).toBe(1);
    await expect.poll(() => record.logpushPayloads.length, { timeout: 30_000 }).toBe(1);
    expect(record.postCreatePayloads[0]).toMatchObject({
        platform: 'lens',
        platform_id: LENS_ACCOUNT,
        post_id: 'hermetic-published-take-1',
        ua_type: 'web',
    });
    expect(record.logpushPayloads[0]).toMatchObject({
        source: 'Lens',
        platform: 'lens',
        platform_id: LENS_ACCOUNT,
        post_id: 'hermetic-published-take-1',
    });

    await expect
        .poll(async () => (await readDataLayerEvents(page)).find((event) => event.name === 'lens_post_send_success'), {
            timeout: 15_000,
        })
        .toMatchObject({
            name: 'lens_post_send_success',
            params: {
                include_lens_post: 'Y',
                lens_id: `hex:${LENS_ACCOUNT}`,
                lens_handle: LENS_HANDLE,
                lens_post_ids: ['hermetic-published-take-1'],
            },
        });
    await page.screenshot({ path: `${SHOTS}/02-take-published.png` });

    // 2. Reply to the existing Take cell via the Comment action.
    const existingTake = page.locator('article', { hasText: TAKE_POST_CONTENT }).first();
    await expect(existingTake).toBeVisible({ timeout: 30_000 });
    await existingTake.getByRole('button', { name: 'Comment', exact: true }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('[contenteditable="true"]').first()).toBeVisible({ timeout: 30_000 });
    await dialog.locator('[contenteditable="true"]').first().click();
    await page.keyboard.type('Hermetic reply telemetry check');
    await dialog.getByRole('button', { name: 'Send post', exact: true }).click();

    await expect.poll(() => record.postCreatePayloads.length, { timeout: 30_000 }).toBe(2);
    await expect.poll(() => record.logpushPayloads.length, { timeout: 30_000 }).toBe(2);
    expect(record.postCreatePayloads[1]).toMatchObject({
        platform: 'lens',
        platform_id: LENS_ACCOUNT,
        post_id: 'hermetic-published-take-2',
    });

    await expect
        .poll(async () => (await readDataLayerEvents(page)).find((event) => event.name === 'lens_post_reply_success'), {
            timeout: 15_000,
        })
        .toMatchObject({
            name: 'lens_post_reply_success',
            params: {
                lens_id: `hex:${LENS_ACCOUNT}`,
                lens_handle: LENS_HANDLE,
                target_lens_post_id: TAKE_POST_ID,
                is_self: 'N',
            },
        });
    await page.screenshot({ path: `${SHOTS}/03-take-replied.png` });

    // 3. Click Share on the existing Take cell as a Firefly-Lens-only user.
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await existingTake.locator('footer').getByRole('button', { name: 'Share', exact: true }).click();

    await expect
        .poll(async () => (await readDataLayerEvents(page)).find((event) => event.name === 'lens_post_share_success'), {
            timeout: 15_000,
        })
        .toMatchObject({
            name: 'lens_post_share_success',
            params: {
                lens_id: `hex:${LENS_ACCOUNT}`,
                lens_handle: LENS_HANDLE,
                target_lens_post_id: TAKE_POST_ID,
                is_self: 'N',
            },
        });
    await page.screenshot({ path: `${SHOTS}/04-take-shared.png` });

    expect(pageErrors).toEqual([]);
});
