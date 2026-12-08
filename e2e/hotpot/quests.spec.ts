import { Buffer } from 'node:buffer';

import { expect, type Page, test } from '@playwright/test';

import { fireflyStateValue } from '../hermetic/seedFireflySession';

const tweetId = '2081234567890123456';

async function openCampaign(
    page: Page,
    options: {
        configuredId?: string;
        standalone?: boolean;
        loggedOut?: boolean;
        /** Whether the host has an X session; `false` answers the FW-8200 probe as signed out. */
        xLoggedIn?: boolean;
        failClaim?: boolean;
        repost?: () => Promise<{ reposted: true } | null>;
    } = {},
) {
    const calls = { reposts: [] as string[], claims: 0, logins: 0 };
    const loginSources: Array<string | undefined> = [];
    let claimed = false;
    let xLoggedIn = options.xLoggedIn ?? true;
    const state = JSON.parse(fireflyStateValue());
    state.state.currentProfileSession +=
        ':::::' + Buffer.from(JSON.stringify({ accessToken: 'hotpot-test-token' })).toString('base64');
    if (!options.loggedOut) {
        await page.addInitScript((value) => localStorage.setItem('firefly-state', value), JSON.stringify(state));
    }
    await page.exposeFunction('loginForTest', (source?: string) => {
        calls.logins += 1;
        loginSources.push(source);
    });
    await page.exposeFunction('xLoggedInForTest', () => xLoggedIn);
    await page.exposeFunction('repostForTest', async (id: string) => {
        calls.reposts.push(id);
        return options.repost ? options.repost() : { reposted: true };
    });
    await page.route('**/test-hotpot-host', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><html><body style="margin:0"><iframe title="Hotpot" src="/campaigns-iframe/hotpot" style="width:100%;height:100vh;border:0"></iframe><script>
            window.addEventListener('message', async (event) => {
                if (event.origin !== location.origin || event.data.type !== 'iframe-bridge-request') return;
                const { method, id, params } = event.data;
                let payload;
                try {
                    if (method === 'login') { await window.loginForTest(params?.source); return; }
                    if (method === 'is_twitter_logged_in') {
                        payload = { result: { loggedIn: await window.xLoggedInForTest() } };
                        event.source.postMessage({ type: 'iframe-bridge-response', method, id, payload }, { targetOrigin: location.origin });
                        return;
                    }
                    if (method !== 'repost_twitter') throw new Error('Unexpected bridge method: ' + method);
                    payload = { result: await window.repostForTest(params.tweetId) };
                } catch (error) { payload = { error: error.message }; }
                event.source.postMessage({ type: 'iframe-bridge-response', method, id, payload }, { targetOrigin: location.origin });
            });
        </script></body></html>`,
        }),
    );
    await page.route('https://*.firefly.land/**', async (route) => {
        const path = new URL(route.request().url()).pathname;
        let data: unknown;
        if (path === '/v1/t2049-hotpot') {
            data = {
                status: 'ongoing',
                default_prize_amount: 50,
                start_time: '2026-01-01T00:00:00Z',
                end_time: '2099-01-01T00:00:00Z',
            };
        } else if (path === '/v1/t2049-hotpot/winners') {
            data = [];
        } else if (path === '/v1/t2049-hotpot/me') {
            data = {
                registered: true,
                status: claimed ? 'eligible' : 'registered',
                claimed_task_count: claimed ? 3 : 2,
                total_task_count: 3,
                voucher: null,
            };
        } else if (path === '/v2/accountConnection') {
            data = { twitter: { connected: [{ id: 'viewer' }] } };
        } else if (path === '/v1/task') {
            data = {
                tasks: [
                    { id: 1, taskName: 'share_event', status: 'claimed' },
                    { id: 2, taskName: 'follow_users', status: 'claimed' },
                    {
                        id: 3,
                        taskName: 'submit_entry',
                        status: claimed ? 'claimed' : null,
                        config: {
                            validator: 'client',
                            conditions: [{ type: 'submit_entry', tweet_id: options.configuredId ?? tweetId }],
                        },
                    },
                ],
            };
        } else if (path === '/v1/task/claim') {
            calls.claims += 1;
            expect(route.request().postDataJSON()).toEqual({
                activity_name: 't2049_hotpot_2026',
                task_name: 'submit_entry',
            });
            if (options.failClaim && calls.claims === 1) {
                await route.fulfill({ status: 503, json: { code: 503, error: ['Temporary failure'], data: null } });
                return;
            }
            claimed = true;
            data = { taskName: 'submit_entry', status: 'claimed' };
        } else {
            throw new Error('Unexpected backend request: ' + path);
        }
        await route.fulfill({ json: { code: 0, data } });
    });
    await page.goto(options.standalone ? '/campaigns-iframe/hotpot' : '/test-hotpot-host');
    const surface = options.standalone ? page : page.frameLocator('iframe');
    await expect(surface.locator('#quests').getByRole('button', { name: 'COMPLETED', exact: true })).toHaveCount(
        options.loggedOut ? 0 : 2,
    );
    const row = surface.locator('#quests h4').filter({ hasText: 'Repost This Giveaway' }).locator('../../../..');
    return {
        calls,
        loginSources,
        row,
        button: row.getByRole('button'),
        setXLoggedIn: (value: boolean) => {
            xLoggedIn = value;
        },
    };
}

test('reposts the configured post once and claims only after success', async ({ page }) => {
    let resolveRepost!: (value: { reposted: true }) => void;
    const pending = new Promise<{ reposted: true }>((resolve) => {
        resolveRepost = resolve;
    });
    const { calls, row, button } = await openCampaign(page, { repost: () => pending });
    await button.click();
    await expect(button).toBeDisabled();
    await button.dispatchEvent('click');
    await expect.poll(() => calls.reposts).toEqual([tweetId]);
    expect(calls.claims).toBe(0);
    resolveRepost({ reposted: true });
    await expect(button).toHaveText('COMPLETED');
    expect(calls.claims).toBe(1);
    await expect(row).toContainText('Repost the X giveaway post to complete your entry.');
});

test('failed reposts stay incomplete and can be retried', async ({ page }) => {
    let attempts = 0;
    const { calls, row, button } = await openCampaign(page, {
        repost: async () => {
            if (++attempts === 1) throw new Error('X rate limit');
            return { reposted: true };
        },
    });
    await button.click();
    await expect(row.getByRole('alert')).toHaveText('Could not complete this task. Please try again.');
    expect(calls.claims).toBe(0);
    await button.click();
    await expect(button).toHaveText('COMPLETED');
    expect(calls.reposts).toEqual([tweetId, tweetId]);
});

test('failed claims can be retried after a successful repost', async ({ page }) => {
    const { calls, row, button } = await openCampaign(page, { failClaim: true });
    await button.click();
    await expect(row.getByRole('alert')).toHaveText('Could not update task progress. Please try again.');
    await button.click();
    await expect(button).toHaveText('COMPLETED');
    expect(calls.claims).toBe(2);
});

for (const configuredId of ['', 'REPLACE_GIVEAWAY_TWEET_ID', '../invalid']) {
    test(`does not repost a fallback when the backend ID is invalid: ${configuredId}`, async ({ page }) => {
        const { calls, row, button } = await openCampaign(page, { configuredId });
        await button.click();
        await expect(row.getByRole('alert')).toHaveText(
            'The giveaway post is not available yet. Please try again later.',
        );
        expect(calls).toEqual({ reposts: [], claims: 0, logins: 0 });
    });
}

test('missing X session does not claim the task', async ({ page }) => {
    const { calls, row, button } = await openCampaign(page, { repost: async () => null });
    await button.click();
    await expect(row.getByRole('alert')).toHaveText('Sign in to X and try again.');
    expect(calls.claims).toBe(0);
});

test('shows Sign in to X while the host has no X session, even if X is bound (FW-8200)', async ({ page }) => {
    const { calls, loginSources, row, button, setXLoggedIn } = await openCampaign(page, { xLoggedIn: false });
    await expect(button).toHaveText('Sign in to X →');
    await expect(button).toBeEnabled();
    await expect(row).not.toContainText('Complete it');

    await button.click();
    await expect.poll(() => loginSources).toEqual(['Twitter']);
    expect(calls.reposts).toEqual([]);
    expect(calls.claims).toBe(0);

    // The host's login modal reports nothing back; the page picks the new X session up on its own.
    setXLoggedIn(true);
    await expect(button).toHaveText('Complete it →', { timeout: 10_000 });
});

test('a host that answers the X probe as signed in keeps the normal button (FW-8200)', async ({ page }) => {
    const { button } = await openCampaign(page, { xLoggedIn: true });
    await expect(button).toHaveText('Complete it →');
});

test('standalone page explains that a Firefly host is required', async ({ page }) => {
    const { calls, row, button } = await openCampaign(page, { standalone: true });
    await button.click();
    await expect(row.getByRole('alert')).toHaveText('Open this activity in Firefly to repost and complete this task.');
    expect(calls).toEqual({ reposts: [], claims: 0, logins: 0 });
});

test('logged-out visitors see Sign in to X and start the X login', async ({ page }) => {
    const { calls, loginSources, row, button } = await openCampaign(page, { loggedOut: true });
    await expect(button).toHaveText('Sign in to X →');
    await button.click();
    await expect.poll(() => calls.logins).toBe(1);
    expect(loginSources).toEqual(['Twitter']);
    await expect(row.getByRole('alert')).toHaveCount(0);
    expect(calls.reposts).toEqual([]);
    expect(calls.claims).toBe(0);
});

test('Chinese task copy renders on mobile and desktop', async ({ page }, testInfo) => {
    await openCampaign(page);
    await page.context().addCookies([{ name: 'hotpot-locale', value: 'zh-Hans', url: 'http://localhost:3008' }]);
    await page.reload();
    const quests = page.frameLocator('iframe').locator('#quests');
    await expect(quests).toContainText('转发本次抽奖');
    await expect(quests).toContainText('转发 X 抽奖推文，完成参与任务。');
    await quests.screenshot({ path: testInfo.outputPath('quests-desktop.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
        const iframe = document.querySelector('iframe');
        if (iframe?.contentDocument) iframe.style.height = `${iframe.contentDocument.body.scrollHeight}px`;
    });
    await quests.screenshot({ path: testInfo.outputPath('quests-mobile.png') });
});
