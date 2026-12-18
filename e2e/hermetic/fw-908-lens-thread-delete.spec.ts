import { Buffer } from 'node:buffer';

import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    buildLensThreadPosts,
    LENS_THREAD_AUTHOR_ADDRESS,
    LENS_THREAD_AUTHOR_HANDLE,
    LENS_THREAD_P1_CONTENT,
    LENS_THREAD_P1_ID,
    LENS_THREAD_P1_SLUG,
    LENS_THREAD_P2_CONTENT,
    LENS_THREAD_P2_ID,
    LENS_THREAD_P2_SLUG,
    LENS_THREAD_P3_CONTENT,
    LENS_THREAD_P3_DELETED_MID_SLUG,
    LENS_THREAD_P3_ID,
    LENS_THREAD_P3_SLUG,
    lensThreadAuthor,
} from './server-mock/fixtures.mjs';
import { requireServerMock } from './takes';

const SHOTS = '.ff-task/FW-908/verification';

function b64(json: string): string {
    return Buffer.from(json, 'utf8').toString('base64');
}

function b64Url(json: string): string {
    return Buffer.from(json, 'utf8').toString('base64url');
}

function lensStateValue() {
    const now = Date.now();
    const expSec = Math.floor(now / 1000) + 3600;
    const fakeJwt = `${b64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64Url(JSON.stringify({ exp: expSec }))}.sig`;
    const core = {
        type: 'Lens',
        profileId: LENS_THREAD_AUTHOR_ADDRESS,
        token: fakeJwt,
        createdAt: now,
        expiresAt: now + 3600 * 1000,
    };
    const serializedSession = `Lens:${b64(JSON.stringify(core))}:fake-refresh:${LENS_THREAD_AUTHOR_ADDRESS}:fake-id`;
    const profile = {
        profileId: LENS_THREAD_AUTHOR_ADDRESS,
        profileSource: 'Lens',
        source: 'Lens',
        displayName: 'Hermetic Thread Author',
        handle: LENS_THREAD_AUTHOR_HANDLE,
        fullHandle: `lens/${LENS_THREAD_AUTHOR_HANDLE}`,
        pfp: '',
        followerCount: 10,
        followingCount: 5,
        status: 'active',
        verified: false,
        isProUser: false,
        address: LENS_THREAD_AUTHOR_ADDRESS,
    };

    return JSON.stringify({
        state: {
            accounts: [{ profile, session: serializedSession }],
            currentProfile: profile,
            currentProfileSession: serializedSession,
            status: 'idle',
        },
        version: 0,
    });
}

async function stubLensBackend(page: Page, deletedIds: Set<string>) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });

    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.route('**/v2/wallet/profileinfo**', (route) =>
        route.fulfill({
            json: {
                code: 0,
                data: {
                    walletProfiles: [],
                    solanaWalletProfiles: [],
                    lensProfilesV3: [],
                    farcasterProfiles: [],
                    twitterProfiles: [],
                    bskyProfiles: [],
                },
            },
        }),
    );

    await page.route('https://api.lens.xyz/graphql', (route) => {
        const body = route.request().postDataJSON() as {
            operationName?: string;
            variables?: Record<string, any>;
        };
        const { operationName, variables } = body;

        if (operationName === 'Me') {
            return route.fulfill({
                json: {
                    data: {
                        me: {
                            loggedInAs: {
                                __typename: 'AccountOwned',
                                account: lensThreadAuthor(),
                            },
                        },
                    },
                },
            });
        }

        if (operationName === 'FireflyLensDeletePost') {
            const targetId = variables?.request?.post as string | undefined;
            if (targetId) deletedIds.add(targetId);
            return route.fulfill({
                json: {
                    data: {
                        value: {
                            __typename: 'DeletePostResponse',
                            hash: `0x${'a'.repeat(64)}`,
                        },
                    },
                },
            });
        }

        if (operationName === 'FireflyLensAccount' || operationName === 'FireflyLensAccountWithStats') {
            const account = lensThreadAuthor();
            return route.fulfill({
                json:
                    operationName === 'FireflyLensAccountWithStats'
                        ? { data: { account, accountStats: { graphFollowStats: { followers: 10, following: 5 } } } }
                        : { data: { account } },
            });
        }

        const reqPost = variables?.request?.post as string | undefined;
        const p3Slug =
            reqPost === LENS_THREAD_P3_DELETED_MID_SLUG ? LENS_THREAD_P3_DELETED_MID_SLUG : LENS_THREAD_P3_SLUG;
        const { p1, p2, p3 } = buildLensThreadPosts({ deletedIds, p3Slug });

        if (operationName === 'FireflyLensPost') {
            const byKey: Record<string, unknown> = {
                [LENS_THREAD_P1_ID]: p1,
                [LENS_THREAD_P1_SLUG]: p1,
                [LENS_THREAD_P2_ID]: p2,
                [LENS_THREAD_P2_SLUG]: p2,
                [LENS_THREAD_P3_ID]: p3,
                [LENS_THREAD_P3_SLUG]: p3,
                [LENS_THREAD_P3_DELETED_MID_SLUG]: p3,
            };
            const value = reqPost ? (byKey[reqPost] ?? null) : null;
            return route.fulfill({ json: { data: { value } } });
        }

        if (operationName === 'FireflyLensPostReferences') {
            const referenced = variables?.request?.referencedPost as string | undefined;
            // Mirrors lens-backend get_post_references_db: deleted posts are never returned in postReferences.
            const items =
                referenced === LENS_THREAD_P1_ID
                    ? deletedIds.has(LENS_THREAD_P2_ID)
                        ? []
                        : [p2]
                    : referenced === LENS_THREAD_P2_ID
                      ? deletedIds.has(LENS_THREAD_P3_ID)
                          ? []
                          : [p3]
                      : [];
            return route.fulfill({
                json: { data: { postReferences: { items, pageInfo: { next: null } } } },
            });
        }

        if (operationName === 'FireflyLensPosts') {
            const postTypes = (variables?.request?.filter?.postTypes as string[] | undefined) ?? [];
            const items = postTypes.includes('COMMENT')
                ? [p3, p2].filter((item) => !deletedIds.has(item.id))
                : [p1].filter((item) => !deletedIds.has(item.id));
            return route.fulfill({
                json: { data: { posts: { items, pageInfo: { next: null } } } },
            });
        }

        return route.fulfill({
            json: { data: {} },
        });
    });
}

test.describe('FW-908 Lens thread middle-post deletion', () => {
    test.beforeEach(requireServerMock);

    test('deleting a middle post stays on detail with deleted placeholder, preserves follow-up posts, and breaks timeline thread', async ({
        context,
        page,
    }) => {
        const deletedIds = new Set<string>();
        await context.addInitScript(
            ([key, val]) => {
                window.localStorage.setItem(key, val);
            },
            ['lens-state', lensStateValue()] as const,
        );
        await stubLensBackend(page, deletedIds);

        // 1. Open the thread root detail page: all 3 posts render as a thread.
        const response = await page.goto(`/post/lens/${LENS_THREAD_P1_SLUG}`);
        expect(response?.status()).toBe(200);

        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P2_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible({ timeout: 30_000 });
        await page.screenshot({ path: `${SHOTS}/01-detail-before-delete.png`, fullPage: true });

        // 2. Delete the middle post (P2) from its More menu.
        const p2Article = page.locator('article[data-href]', { hasText: LENS_THREAD_P2_CONTENT });
        await p2Article.locator('[aria-label="More"]').click();
        await page.getByRole('menuitem', { name: 'Delete post' }).click();

        // Must stay on detail page, replace P2 with the deleted placeholder, and keep P1 + P3 visible.
        await expect(page).toHaveURL(new RegExp(`/post/lens/${LENS_THREAD_P1_SLUG}$`));
        await expect(page.getByText('Post has been deleted')).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toBeVisible();
        await expect(page.getByText(LENS_THREAD_P2_CONTENT)).toHaveCount(0);
        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible();
        await page.screenshot({ path: `${SHOTS}/02-detail-after-delete.png`, fullPage: true });

        // 3. Cold-load the follow-up post (P3) after P2 was deleted (postReferences(P1) omits P2):
        // upward reconstruction restores P1 -> [Post has been deleted] -> P3.
        const p3Response = await page.goto(`/post/lens/${LENS_THREAD_P3_DELETED_MID_SLUG}`);
        expect(p3Response?.status()).toBe(200);

        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText('Post has been deleted')).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible({ timeout: 30_000 });
        await page.screenshot({ path: `${SHOTS}/03-followup-detail-reconstructed.png`, fullPage: true });

        // 4. Open the author's Profile Replies tab: P3 renders without the deleted parent P2 or ancestor P1.
        const repliesResponse = await page.goto(`/profile/lens/${LENS_THREAD_AUTHOR_HANDLE}/replies`);
        expect(repliesResponse?.status()).toBe(200);

        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toHaveCount(0);
        await expect(page.getByText(LENS_THREAD_P2_CONTENT)).toHaveCount(0);
        await expect(page.getByText('Post has been deleted')).toHaveCount(0);
        await page.screenshot({ path: `${SHOTS}/04-profile-replies-disconnected.png`, fullPage: true });
    });

    test('deleting the root post of a Lens thread stays on detail page and replaces it with deleted placeholder', async ({
        context,
        page,
    }) => {
        const deletedIds = new Set<string>();
        await context.addInitScript(
            ([key, val]) => {
                window.localStorage.setItem(key, val);
            },
            ['lens-state', lensStateValue()] as const,
        );
        await stubLensBackend(page, deletedIds);

        const response = await page.goto(`/post/lens/${LENS_THREAD_P1_SLUG}`);
        expect(response?.status()).toBe(200);

        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P2_CONTENT)).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible({ timeout: 30_000 });

        const p1Article = page.locator('article[data-href]', { hasText: LENS_THREAD_P1_CONTENT });
        await p1Article.locator('[aria-label="More"]').click();
        await page.getByRole('menuitem', { name: 'Delete post' }).click();

        await expect(page).toHaveURL(new RegExp(`/post/lens/${LENS_THREAD_P1_SLUG}$`));
        await expect(page.getByText('Post has been deleted')).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText(LENS_THREAD_P1_CONTENT)).toHaveCount(0);
        await expect(page.getByText(LENS_THREAD_P2_CONTENT)).toBeVisible();
        await expect(page.getByText(LENS_THREAD_P3_CONTENT)).toBeVisible();
        await page.screenshot({ path: `${SHOTS}/05-root-deleted-in-thread.png`, fullPage: true });
    });
});
