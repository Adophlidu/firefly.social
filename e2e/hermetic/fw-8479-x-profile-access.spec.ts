import { expect, test } from './fixtures';
import { X_MISSING_HANDLE, X_NITTER_MISS_HANDLE, X_POISONED_NITTER_HANDLE } from './server-mock/fixtures.mjs';
import { requireServerMock } from './takes';

const AVATAR_IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

test.beforeEach(requireServerMock);

test('recovers an X profile on SSR when Nitter serves a poisoned cached 404', async ({ page }) => {
    await page.route('https://nitter.r2d2.to/**', (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === `/api/${X_POISONED_NITTER_HANDLE}/profile`) {
            return route.fulfill({
                status: 200,
                json: {
                    code: 0,
                    data: {
                        user: {
                            id: '990000000000008478',
                            username: X_POISONED_NITTER_HANDLE,
                            fullname: 'Poisoned Nitter Recovered',
                            location: '',
                            website: '',
                            bio: 'recovered.eth',
                            userPic: '',
                            banner: '',
                            pinnedTweet: 0,
                            following: 13,
                            followers: 1,
                            tweets: 25,
                            likes: 5,
                            media: 0,
                            verifiedType: 'None',
                            protected: false,
                            suspended: false,
                            joinDate: 1670151964,
                        },
                        photoRail: [],
                        pinned: null,
                    },
                },
            });
        }
        return route.fulfill({
            status: 200,
            json: { code: 0, data: { pagination: { beginning: true, top: '', bottom: '' }, timeline: [] } },
        });
    });

    const response = await page.goto(`/profile/x/${X_POISONED_NITTER_HANDLE}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Poisoned Nitter Recovered', level: 1 })).toBeVisible();
    await expect(page.getByRole('main').getByText(`@${X_POISONED_NITTER_HANDLE}`)).toBeVisible();
});

test('defers to client and loads X profile via official API when Nitter persistently returns not_found', async ({
    page,
}) => {
    await page.route('https://nitter.r2d2.to/**', (route) =>
        route.fulfill({ status: 404, json: { code: -1, error: 'User not found', error_type: 'not_found' } }),
    );
    await page.route(`**/api/twitter/username/${X_NITTER_MISS_HANDLE}`, (route) =>
        route.fulfill({
            status: 200,
            json: {
                success: true,
                data: {
                    id: '990000000000008479',
                    username: X_NITTER_MISS_HANDLE,
                    name: 'Official Fallback User',
                    description: 'official.eth',
                    profile_image_url: AVATAR_IMAGE,
                    public_metrics: {
                        followers_count: 1,
                        following_count: 13,
                    },
                },
            },
        }),
    );
    await page.route('**/api/twitter/userTimeline/**', (route) =>
        route.fulfill({ status: 200, json: { success: true, data: { data: [], meta: { result_count: 0 } } } }),
    );
    await page.route('**/api/twitter/user/*/pinned', (route) =>
        route.fulfill({ status: 200, json: { success: true, data: null } }),
    );

    const response = await page.goto(`/profile/x/${X_NITTER_MISS_HANDLE}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Official Fallback User', level: 1 })).toBeVisible();
    await expect(page.getByRole('main').getByText(`@${X_NITTER_MISS_HANDLE}`)).toBeVisible();
});

test('still renders Profile not found when an X handle genuinely does not exist', async ({ page }) => {
    await page.route('https://nitter.r2d2.to/**', (route) =>
        route.fulfill({
            status: 200,
            json: {
                code: 0,
                data: {
                    user: {
                        id: '',
                        username: X_MISSING_HANDLE,
                        fullname: '',
                        location: '',
                        website: '',
                        bio: '',
                        userPic: '',
                        banner: '',
                        pinnedTweet: 0,
                        following: 0,
                        followers: 0,
                        tweets: 0,
                        likes: 0,
                        media: 0,
                        verifiedType: 'None',
                        protected: false,
                        suspended: false,
                        joinDate: -62169984000,
                    },
                    photoRail: [],
                    pinned: null,
                },
            },
        }),
    );
    await page.route(`**/api/twitter/username/${X_MISSING_HANDLE}`, (route) =>
        route.fulfill({
            status: 404,
            json: {
                success: false,
                error: {
                    code: 40001,
                    message: `Not Found Error: Could not find user with username: [${X_MISSING_HANDLE}].`,
                },
            },
        }),
    );

    await page.goto(`/profile/x/${X_MISSING_HANDLE}`);
    await expect(page.getByText('Profile not found')).toBeVisible();
});
