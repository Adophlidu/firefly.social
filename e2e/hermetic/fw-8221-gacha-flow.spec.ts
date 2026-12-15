import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    expectNetworkOnEveryCall,
    ok,
    PREPARED_PULL,
    PULL_SESSION_ID,
    PULL_STARTED,
    pullHistoryGroup,
    pullSession,
    readyAccountHandlers,
    renaissAccount,
    type RenaissHandler,
    type RenaissRouteKey,
    resolvedPullSession,
    scriptedPullSession,
    SESSION_V2_RESOLVED_EVENTS,
    SESSION_V2_STAGE_EVENTS,
    setupCards,
    skipUnlessCardsEnabled,
    userPullHistory,
    ZACIAN_OFFER,
} from './fixtures/cards';

/** FW-8221 pull flow on the pack page (signed in, Renaiss account ready unless stated). */

const PACK_URL = '/cards/pack/pandora-28';

function pullHandlers(
    extra: Partial<Record<RenaissRouteKey, RenaissHandler>> = {},
): Partial<Record<RenaissRouteKey, RenaissHandler>> {
    return {
        ...readyAccountHandlers(100),
        prepare: () => ok(PREPARED_PULL),
        stream: () => ok(PULL_STARTED),
        session: resolvedPullSession(),
        ...extra,
    };
}

/**
 * Starts a pull and leaves the rip stage for the result: Skip while the stage is still playing,
 * Continue once every card is revealed.
 */
async function ripAndSkipStage(page: Page) {
    await page.getByRole('button', { name: 'Rip a pack for $28' }).click();
    await page
        .getByRole('dialog', { name: 'Opening the pack' })
        .getByRole('button', { name: /^(Skip|Continue)$/ })
        .click({ timeout: 20_000 });
}

test.beforeEach(async ({ request }) => {
    await skipUnlessCardsEnabled(request);
});

test.describe('AC-21 / AC-22 / AC-24 / AC-25 rip a pack', () => {
    test('prepare → submit → session polling → congratulations modal with the drawn card; Done closes it', async ({
        page,
    }) => {
        const stubs = await setupCards(page, { handlers: pullHandlers() });
        await page.goto(PACK_URL);

        await ripAndSkipStage(page);

        // The headlessui dialog wrapper has no box of its own; assert on its heading.
        const dialog = page.getByRole('dialog').filter({ hasText: 'Congratulations!' });
        await expect(dialog.getByRole('heading', { name: 'Congratulations!' })).toBeVisible();
        await expect(dialog).toContainText('Tier C Card!');
        await expect(dialog).toContainText('Pokemon Japanese Expedition');
        await expect(dialog).toContainText('Art Rare #87 Zacian');
        // No offer for this draw: Done only.
        await expect(dialog.getByRole('button', { name: /Accept for/ })).toHaveCount(0);

        const [prepare] = stubs.callsOf('prepare');
        expect(prepare?.method).toBe('POST');
        expect(prepare?.body).toMatchObject({ packSlug: 'pandora-28', quantity: 1 });
        expect(prepare?.body?.network).toMatch(/^(mainnet|testnet)$/);

        const streams = stubs.callsOf('stream');
        expect(streams).toHaveLength(1);
        // The prepared payload goes back unmodified, as a plain JSON request (no SSE).
        expect(streams[0]?.body).toMatchObject(PREPARED_PULL);
        // Pending → opening → resolved, every poll on the session the POST returned.
        const sessions = stubs.callsOf('session');
        expect(sessions.length).toBeGreaterThanOrEqual(3);
        expect(sessions.every((call) => call.method === 'GET' && call.param === PULL_SESSION_ID)).toBe(true);
        expectNetworkOnEveryCall(sessions);

        await dialog.getByRole('button', { name: 'Done' }).click();
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('button', { name: 'Rip a pack for $28' })).toBeEnabled();
    });

    test('a draw with a buyback offer can be sold; the success modal offers another rip', async ({ page }) => {
        const stubs = await setupCards(page, {
            handlers: pullHandlers({
                offers: () => ok({ offers: [ZACIAN_OFFER], pagination: { hasMore: false, offset: 0, limit: 20 } }),
                buyback: () => ok({ totalAmountInUsdt: '23800000000000000000', txHash: '0xdef' }),
            }),
        });
        await page.goto(PACK_URL);

        await ripAndSkipStage(page);

        const result = page.getByRole('dialog').filter({ hasText: 'Congratulations!' });
        await expect(result).toContainText('85% Community Offer');
        await result.getByRole('button', { name: 'Accept for $23.8' }).click();

        const sold = page.getByRole('dialog').filter({ hasText: 'You successfully sold the item for' });
        await expect(sold).toContainText('You successfully sold the item for $23.8');
        await expect(sold.getByRole('button', { name: 'Rip another pack for $28' })).toBeVisible();

        const [buyback] = stubs.callsOf('buyback');
        expect(buyback?.body).toMatchObject({
            cardPackId: ZACIAN_OFFER.packId,
            buybackAuth: ZACIAN_OFFER.buybackAuthorization,
        });

        await sold.getByRole('button', { name: 'Done' }).click();
        await expect(sold).toBeHidden();
    });
});

test.describe('AC-20 account setup', () => {
    test('a not-ready account is created before the pull', async ({ page }) => {
        let ready = false;
        const stubs = await setupCards(page, {
            handlers: pullHandlers({
                account: () => ok(renaissAccount(ready)),
                createAccount: () => {
                    ready = true;
                    return ok(renaissAccount(true));
                },
            }),
        });
        await page.goto(PACK_URL);

        await ripAndSkipStage(page);
        await expect(
            page
                .getByRole('dialog')
                .filter({ hasText: 'Congratulations!' })
                .getByRole('heading', { name: 'Congratulations!' }),
        ).toBeVisible();

        const order = stubs.calls.map((call) => call.key);
        expect(order.indexOf('createAccount')).toBeGreaterThan(-1);
        expect(order.indexOf('createAccount')).toBeLessThan(order.indexOf('prepare'));
    });
});

test.describe('Renaiss v2 pull session', () => {
    test('stage events then `draws_resolved` show the drawn card', async ({ page }) => {
        const stubs = await setupCards(page, {
            handlers: pullHandlers({ session: resolvedPullSession(SESSION_V2_RESOLVED_EVENTS) }),
        });
        await page.goto(PACK_URL);

        await ripAndSkipStage(page);

        const dialog = page.getByRole('dialog').filter({ hasText: 'Congratulations!' });
        await expect(dialog.getByRole('heading', { name: 'Congratulations!' })).toBeVisible();
        await expect(dialog).toContainText('Tier C Card!');
        await expect(dialog).toContainText('Art Rare #87 Zacian');
        expect(stubs.callsOf('stream')).toHaveLength(1);
    });

    test('a resolved session without draws takes the card from the grouped pull history', async ({ page }) => {
        let historyReads = 0;
        const stubs = await setupCards(page, {
            handlers: pullHandlers({
                session: scriptedPullSession(
                    pullSession('pending'),
                    pullSession('resolved', [...SESSION_V2_STAGE_EVENTS, { event: 'draws_resolved', data: {} }]),
                ),
                // The snapshot before the pull is empty; the pull is listed afterwards.
                userPullHistory: () => userPullHistory(historyReads++ === 0 ? [] : [pullHistoryGroup()]),
            }),
        });
        await page.goto(PACK_URL);

        await ripAndSkipStage(page);

        const dialog = page.getByRole('dialog').filter({ hasText: 'Congratulations!' });
        await expect(dialog.getByRole('heading', { name: 'Congratulations!' })).toBeVisible({ timeout: 15_000 });
        await expect(dialog).toContainText('Tier C Card!');
        await expect(dialog).toContainText('Art Rare #87 Zacian');
        expect(stubs.callsOf('stream')).toHaveLength(1);
        expect(stubs.callsOf('userPullHistory').length).toBeGreaterThanOrEqual(2);
    });
});

test.describe('AC-23 pull failures', () => {
    test('a stream that ended before the reveal says the pull may still be processing and never re-sends it', async ({
        page,
    }) => {
        const stubs = await setupCards(page, {
            handlers: pullHandlers({
                session: scriptedPullSession(
                    pullSession('opening', SESSION_V2_STAGE_EVENTS),
                    pullSession('failed', SESSION_V2_STAGE_EVENTS, 'incomplete_stream'),
                ),
            }),
        });
        await page.goto(PACK_URL);

        await page.getByRole('button', { name: 'Rip a pack for $28' }).click();

        // An unknown outcome first polls the pull history for the pull (up to a minute) before
        // giving up with the "may still be processing" toast; the button says so meanwhile.
        await expect(page.getByRole('button', { name: /Checking your pull/ })).toBeVisible();
        await expect(page.getByRole('dialog').filter({ hasText: 'Congratulations!' })).toHaveCount(0);
        // Nothing retries the submitted payload (a re-send would be a 2701 duplicate).
        await page.waitForTimeout(2_000);
        expect(stubs.callsOf('stream')).toHaveLength(1);
        expect(stubs.callsOf('prepare')).toHaveLength(1);
    });

    test('a failed session is reported at once and the button is usable again', async ({ page }) => {
        const stubs = await setupCards(page, {
            handlers: pullHandlers({
                session: scriptedPullSession(
                    pullSession('pending'),
                    pullSession(
                        'failed',
                        [
                            {
                                event: 'pull_failed',
                                data: { code: 'INSUFFICIENT_ALLOWANCE', message: 'Unable to fund the pull.' },
                            },
                        ],
                        'pull_failed',
                    ),
                ),
            }),
        });
        await page.goto(PACK_URL);

        await page.getByRole('button', { name: 'Rip a pack for $28' }).click();

        await expect(
            page.getByText('Your Cards account is not ready to pay yet. Please try again in a moment.'),
        ).toBeVisible();
        await expect(page.getByRole('button', { name: 'Rip a pack for $28' })).toBeEnabled();
        await expect(page.getByRole('dialog').filter({ hasText: 'Congratulations!' })).toHaveCount(0);
        // A definitive failure skips the pull-history reconciliation: only the snapshot read it.
        expect(stubs.callsOf('userPullHistory')).toHaveLength(1);
        expect(stubs.callsOf('stream')).toHaveLength(1);
    });

    test('insufficient cash turns the CTA into Insufficient Balance', async ({ page }) => {
        const stubs = await setupCards(page, { handlers: pullHandlers(readyAccountHandlers(1)) });
        await page.goto(PACK_URL);

        await expect(page.getByRole('button', { name: 'Insufficient Balance' })).toBeVisible();
        await expect(page.getByRole('button', { name: /Rip a pack for/ })).toHaveCount(0);
        expect(stubs.callsOf('prepare')).toHaveLength(0);
    });
});
