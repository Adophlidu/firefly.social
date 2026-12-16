import { expect as baseExpect, type Page, type Route, test as base } from '@playwright/test';

import { expect, test } from './fixtures';

// With trace DOM snapshots on, the `login-modal` open event is never handled by the modal host
// (the Email row spins forever, the dialog never appears); it works with snapshots off and in a
// plain browser. Keep the trace for failures, without snapshots, until that is understood.
const TRACE = { mode: 'retain-on-failure', snapshots: false } as const;
base.use({ trace: TRACE });
test.use({ trace: TRACE });

/**
 * FW-8177 sign-in / sign-up flow, walked branch by branch with the backend stubbed.
 *
 * `stubBackend` serves `/v2/accountConnection` from a mutable account shape, so a test can
 * start with an incomplete account and let the page's own actions (the email passcode modal,
 * the profile form) complete it through the stubbed write endpoints, exactly as the real
 * backend would. The signed-out tests only need the page itself.
 */

interface AccountShape {
    email?: boolean;
    social?: boolean;
    profile?: boolean;
}

function connectionsResponse({ email = true, social = true, profile = true }: AccountShape = {}) {
    const empty = { connected: [], unconnected: [] };
    return {
        code: 200,
        data: {
            account: [
                {
                    account_id: { high: 0, low: 0 },
                    id: 'e2e-test-account',
                    name: 'firefly',
                    platform: 'firefly',
                    connected: true,
                    uid: 'e2e-test-account',
                    displayName: profile ? 'Maggie' : undefined,
                    avatar: profile ? 'https://example.com/maggie.png' : undefined,
                },
            ],
            farcaster: empty,
            lens: empty,
            bsky: empty,
            wallet: {
                connected: [],
                unconnected: [],
                connectedEVM: [],
                connectedSolana: [],
                unconnectedSolana: [],
                unconnectedEVM: [],
            },
            google: empty,
            telegram: empty,
            apple: empty,
            email: email
                ? {
                      connected: [{ id: 'e', name: 'Maggie', platform: 'email', email: 'maggie@example.com' }],
                      unconnected: [],
                  }
                : empty,
            twitter: social
                ? { connected: [{ id: 't', name: 'Maggie', platform: 'twitter', handle: 'maggie' }], unconnected: [] }
                : empty,
        },
    };
}

// a 1x1 transparent PNG, served as the avatar the profile form downloads before uploading
const PNG_1X1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
);

/**
 * Stub every backend the flow can reach. The connections response follows `shape`, which the
 * write stubs mutate: binding an email marks `email`, saving the profile marks `profile`.
 * Everything else on the Firefly API fails fast, so no call leaves the page.
 */
async function stubBackend(page: Page, shape: AccountShape) {
    // Anything the flow does not need fails fast, like the real API does for a fake token.
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('**/v2/accountConnection', (route) => route.fulfill({ json: connectionsResponse(shape) }));
    await page.route('**/desktop/linkInfo', (route) =>
        route.fulfill({ json: { code: 200, data: { session: 'e2e-session' } } }),
    );
    await page.route('**/desktop/statusV2**', (route) =>
        route.fulfill({ json: { code: 200, data: { status: 'pending' } } }),
    );

    // the email passcode modal
    await page.route('**/v3/auth/email/generateOTP', (route) => route.fulfill({ json: { code: 200, data: {} } }));
    await page.route('**/v3/user/bindEmail', (route) => {
        shape.email = true;
        return route.fulfill({ json: { code: 200, data: { account_id: 'e2e-test-account', account_raw_id: 1 } } });
    });

    // the profile form: avatar download through the image proxy, upload to S3, save the profile
    await page.route('**/proxy-image**', (route) => route.fulfill({ body: PNG_1X1, contentType: 'image/png' }));
    await page.route('**/v3/farcaster-hub/uploadMediaToken', (route) =>
        route.fulfill({ json: { code: 200, data: { bucket: 'e2e', region: 'auto' } } }),
    );
    await page.route('**/s3/upload/**', (route) =>
        route.fulfill({ json: { success: true, data: { url: 'https://example.com/avatar.png' } } }),
    );
    await page.route('**/v3/user/profile', (route) => {
        shape.profile = true;
        return route.fulfill({ json: { code: 200, data: {} } });
    });
}

/**
 * The modal host (`modals/index.tsx`) is a deferred chunk; an open dispatched before it mounts
 * is retried for 3 s and then dropped. Under a cold dev server that window is too short, so
 * wait for the chunk before clicking anything that opens a modal. Call before the navigation.
 */
function waitForModalHost(page: Page) {
    return page.waitForResponse(
        (response) => response.request().resourceType() === 'script' && /apps_web_src_modals_/.test(response.url()),
    );
}

/** Fill the "Connect Email" modal that the Email row opens and submit a passcode. */
async function bindEmailThroughModal(page: Page) {
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Connect Email', { exact: true })).toBeVisible();
    await dialog.getByPlaceholder('Your email address').fill('maggie@example.com');
    await dialog.getByRole('button', { name: /send/i }).click();
    await dialog.getByPlaceholder('One-time passcode').fill('123456');
    await dialog.getByRole('button', { name: 'Connect email' }).click();
}

/** Fill the mandatory profile form with a nickname (the avatar is prefilled) and submit it. */
async function completeProfileForm(page: Page) {
    await expect(page.getByRole('heading', { name: 'Set up your Profile' })).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/step=create_account_form/);

    const done = page.getByRole('button', { name: 'Done', exact: true });
    await expect(done).toBeDisabled();
    await page.getByLabel('Nickname').fill('Maggie');
    await expect(done).toBeEnabled();
    await done.click();
}

test.describe('existing user', () => {
    test('with email, social and profile is redirected home silently', async ({ page }) => {
        await stubBackend(page, {});

        await page.goto('/signup');

        await expect(page).toHaveURL(/\/following\/posts/, { timeout: 20_000 });
    });

    test('a complete account returns to the page that asked for the sign-in', async ({ page }) => {
        await stubBackend(page, {});

        await page.goto('/signup?step=login_social_platform&next=%2Fposts%3Ftab%3Dnfts');

        await expect(page).toHaveURL(/\/posts\?tab=nfts$/, { timeout: 20_000 });
    });

    test('missing only the email is asked for it, then welcomed back after skipping', async ({ page }) => {
        await stubBackend(page, { email: false });

        await page.goto('/signup?step=login_social_platform');

        await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible({ timeout: 20_000 });
        // the first check has nothing to go back to
        await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);

        await page.getByRole('button', { name: 'Add Later' }).click();

        await expect(page.getByText('Welcome back to Firefly!')).toBeVisible();
        await expect(page).toHaveURL(/step=success/);
    });

    test('missing only a social account is asked to connect one, then welcomed back', async ({ page }) => {
        await stubBackend(page, { social: false });

        await page.goto('/signup?step=login_social_platform');

        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);

        await page.getByRole('button', { name: 'Next', exact: true }).click();

        await expect(page.getByText('Welcome back to Firefly!')).toBeVisible();
    });

    test('missing email and social walks Add Email -> Connect -> Welcome back -> home', async ({ page }) => {
        await stubBackend(page, { email: false, social: false });

        await page.goto('/signup?step=login_social_platform');

        await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible({ timeout: 20_000 });
        await expect(page).toHaveURL(/step=add_email/);
        await expect(page.getByRole('button', { name: 'Add Google Account' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Add Email' })).toBeVisible();

        await page.getByRole('button', { name: 'Add Later' }).click();

        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible();
        await expect(page).toHaveURL(/step=connect_accounts/);
        for (const name of ['Add X', 'Add Lens', 'Add Farcaster', 'Add Bluesky', 'Add Apple ID', 'Add Telegram']) {
            await expect(page.getByRole('button', { name })).toBeVisible();
        }

        await page.getByRole('button', { name: 'Next', exact: true }).click();

        await expect(page.getByText('Welcome back to Firefly!')).toBeVisible();
        await expect(page).toHaveURL(/step=success/);

        await page.getByRole('button', { name: 'Explore now' }).click();

        await expect(page).toHaveURL(/\/following\/posts/, { timeout: 20_000 });
    });

    test('the Back arrow on Connect returns to the skipped Add Email step', async ({ page }) => {
        await stubBackend(page, { email: false, social: false });

        await page.goto('/signup?step=login_social_platform');
        await page.getByRole('button', { name: 'Add Later' }).click({ timeout: 20_000 });
        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible();

        await page.getByRole('button', { name: 'Back' }).click();

        await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible();
        await expect(page).toHaveURL(/step=add_email/);
    });

    test('binding an email with a passcode moves on by itself', async ({ page }) => {
        await stubBackend(page, { email: false, social: false });
        const modalHost = waitForModalHost(page);

        await page.goto('/signup?step=login_social_platform');
        await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible({ timeout: 20_000 });
        await modalHost;

        await page.getByRole('button', { name: 'Add Email' }).click();
        await bindEmailThroughModal(page);

        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible({ timeout: 20_000 });
        // an email is bound now: nothing to go back to
        await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);
    });

    test('missing only the profile must fill the form, then is welcomed back', async ({ page }) => {
        await stubBackend(page, { profile: false });

        await page.goto('/signup?step=login_social_platform');

        await completeProfileForm(page);

        await expect(page.getByText('Welcome back to Firefly!')).toBeVisible({ timeout: 20_000 });
        await expect(page).toHaveURL(/step=success/);
    });
});

test.describe('new user', () => {
    test.use({ seed: { isNew: true } });

    test('signed up without an email walks every check and lands on the onboarding page', async ({ page }) => {
        await stubBackend(page, { email: false, social: false, profile: false });

        await page.goto('/signup?step=login_social_platform');

        // 2.1 recommend an email (skippable)
        await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible({ timeout: 20_000 });
        await page.getByRole('button', { name: 'Add Later' }).click();

        // 2.2 recommend social accounts (skippable, always shown to a new account)
        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible();
        await page.getByRole('button', { name: 'Next', exact: true }).click();

        // 3.1 the profile is mandatory
        await completeProfileForm(page);

        // 3.2 a new identity gets the onboarding page, not "Welcome back"
        await expect(page.getByText('Your Firefly Identity is now active.')).toBeVisible({ timeout: 20_000 });
        await expect(page.getByText('Welcome back to Firefly!')).toHaveCount(0);
        await expect(page).toHaveURL(/step=success/);

        await page.getByRole('button', { name: 'Explore now' }).click();

        await expect(page).toHaveURL(/\/following\/posts/, { timeout: 20_000 });
    });

    test('signed up with an email still sees the social check and the profile form', async ({ page }) => {
        await stubBackend(page, { social: false, profile: false });

        await page.goto('/signup?step=login_social_platform');

        await expect(page.getByRole('heading', { name: 'Connect more accounts' })).toBeVisible({ timeout: 20_000 });
        await page.getByRole('button', { name: 'Next', exact: true }).click();

        await completeProfileForm(page);

        await expect(page.getByText('Your Firefly Identity is now active.')).toBeVisible({ timeout: 20_000 });
    });
});

base.describe('signed out', () => {
    base(
        'the sign-in step offers Google, X and Email first and folds the remaining social options',
        async ({ page }) => {
            await stubBackend(page, {});

            await page.goto('/signup?step=login_social_platform');

            await baseExpect(page.getByRole('heading', { name: 'Pick a way to sign in' })).toBeVisible();
            await baseExpect(page.getByText('Connect your Web3 social graph or continue with your email.')).toHaveCount(
                0,
            );
            await baseExpect(page.getByText('Scan QR code by Firefly app to access your account')).toBeVisible();
            await baseExpect(page.getByRole('button', { name: 'Firefly App' })).toBeVisible();
            await baseExpect(page.getByRole('button', { name: 'Orb App' })).toBeVisible();
            await baseExpect(page.getByText('Pair code')).toBeVisible();
            const google = page.getByRole('button', { name: 'Google Account', exact: true });
            const x = page.getByRole('button', { name: 'X', exact: true });
            const email = page.getByRole('button', { name: 'Email', exact: true });
            await baseExpect(google).toBeVisible();
            await baseExpect(x).toBeVisible();
            await baseExpect(email).toBeVisible();
            const [googleBox, xBox, emailBox] = await Promise.all([
                google.boundingBox(),
                x.boundingBox(),
                email.boundingBox(),
            ]);
            baseExpect(googleBox!.y).toBeLessThan(xBox!.y);
            baseExpect(xBox!.y).toBeLessThan(emailBox!.y);
            await baseExpect(page.getByRole('button', { name: 'Lens', exact: true })).toHaveCount(0);

            // the caption names the app of the active QR tab
            await page.getByRole('button', { name: 'Orb App' }).click();
            await baseExpect(page.getByText('Scan QR code by Orb app to access your account')).toBeVisible();
            await page.getByRole('button', { name: 'Firefly App' }).click();
            await baseExpect(page.getByText('Scan QR code by Firefly app to access your account')).toBeVisible();

            await page.getByRole('button', { name: 'More social options' }).click();

            for (const name of ['Lens', 'Farcaster', 'Bluesky', 'Telegram', 'Apple ID']) {
                await baseExpect(page.getByRole('button', { name, exact: true })).toBeVisible();
            }
            await baseExpect(page.getByRole('button', { name: 'X', exact: true })).toHaveCount(1);
            await baseExpect(page.getByRole('button', { name: 'Fewer social options' })).toBeVisible();
            // the card scrolls up to the list; the QR code stays mounted above it
            await baseExpect(page.getByRole('button', { name: 'Refresh QR code' })).toBeAttached();

            await page.getByRole('button', { name: 'Fewer social options' }).click();

            await baseExpect(page.getByRole('button', { name: 'X', exact: true })).toBeVisible();
            await baseExpect(page.getByRole('button', { name: 'Lens', exact: true })).toHaveCount(0);
        },
    );

    base('the checks are not reachable without a session', async ({ page }) => {
        await stubBackend(page, {});

        for (const step of ['add_email', 'connect_accounts', 'create_account_form']) {
            await page.goto(`/signup?step=${step}`);
            await baseExpect(page.getByRole('heading', { name: 'Pick a way to sign in' })).toBeVisible();
            await baseExpect(page).toHaveURL(/step=login_social_platform/);
        }
    });

    base(
        'clicking Sign In in the sidebar goes straight to the sign-in step and remembers the page',
        async ({ page }) => {
            await stubBackend(page, {});

            await page.goto('/posts');
            await page.getByRole('button', { name: 'Sign In' }).first().click();

            await baseExpect(page).toHaveURL(/\/signup\?step=login_social_platform&next=%2Fposts$/);
        },
    );
});

test('a failing account lookup shows an inline error with a working Retry', async ({ page }) => {
    await stubBackend(page, { email: false });
    // every lookup fails until the user clicks Retry
    let failing = true;
    await page.route('**/v2/accountConnection', (route) => {
        if (failing) return route.fulfill({ status: 500, json: { code: 500, error: { message: 'boom' } } });
        return route.fulfill({ json: connectionsResponse({ email: false }) });
    });

    await page.goto('/signup?step=login_social_platform');

    await expect(page.getByText('Failed to load your account. Please try again.').first()).toBeVisible({
        timeout: 20_000,
    });
    failing = false;
    await page.getByRole('button', { name: 'Retry', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Add your Email' })).toBeVisible({ timeout: 20_000 });
});
