import { Buffer } from 'node:buffer';

import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { FIREFLY_STATE_KEY } from './seedFireflySession';
import { LONG_EVENT_SLUG } from './server-mock/fixtures.mjs';

const PRIVY_USER_STUB = {
    code: 0,
    data: {
        id: 'did:privy:e2e-dock',
        linked_accounts: [
            {
                type: 'wallet',
                connector_type: 'embedded',
                chain_type: 'ethereum',
                address: '0x0000000000000000000000000000000000000001',
            },
            {
                type: 'wallet',
                connector_type: 'embedded',
                chain_type: 'solana',
                address: '11111111111111111111111111111111',
            },
        ],
    },
};

const AI_QUOTA_STUB = {
    code: 0,
    data: { totalCredits: '100', remainingCredits: '100', usedCredits: '0' },
};

function buildFireflyStateWithUid() {
    const now = Date.now();
    const core = {
        type: 'Firefly',
        profileId: 'e2e-dock-account',
        token: 'e2e-fake-token',
        createdAt: now,
        expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    };
    const coreB64 = Buffer.from(JSON.stringify(core), 'utf8').toString('base64');
    const payloadB64 = Buffer.from(JSON.stringify({ uid: 'e2e-dock-uid' }), 'utf8').toString('base64');
    const serialized = `Firefly:${coreB64}:::0:${payloadB64}:`;
    return JSON.stringify({
        state: {
            accounts: [],
            currentProfile: null,
            currentProfileSession: serialized,
            status: 'idle',
        },
        version: 0,
    });
}

async function stubDockBackends(page: Page) {
    const fireflyState = buildFireflyStateWithUid();
    await page.addInitScript(
        ([key, value]) => {
            window.localStorage.setItem(key, value);
        },
        [FIREFLY_STATE_KEY, fireflyState] as const,
    );
    await page.route('**/v1/privy-api/user', (route) => route.fulfill({ json: PRIVY_USER_STUB }));
    await page.route('**/v1/ai/quota', (route) => route.fulfill({ json: AI_QUOTA_STUB }));
    await page.route('**/wallet-iframe**', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html><body style="margin:0;font-family:sans-serif;padding:16px">Stub Wallet</body></html>',
        }),
    );
    await page.route('**/chat-iframe**', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><html><body style="margin:0;font-family:sans-serif;padding:16px">
                Stub AI
                <script>window.parent.postMessage({ source: 'firefly-chat', type: 'painted' }, window.location.origin);</script>
            </body></html>`,
        }),
    );
    await page.route('**/dm-iframe**', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html><body style="margin:0;font-family:sans-serif;padding:16px">Stub DM</body></html>',
        }),
    );
}

test.describe('FW-8461: Floating Dock & Multi-Panel Window Management', () => {
    test('renders one unified capsule across pages, supports bounded horizontal drag, SPA persistence, and reload reset', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await stubDockBackends(page);
        await page.setViewportSize({ width: 1366, height: 820 });
        await page.goto('/posts', { waitUntil: 'domcontentloaded' });

        const dock = page.locator('[data-floating-dock]');
        const walletBtn = page.locator('[data-dock-button="wallet"]');
        const aiBtn = page.locator('[data-dock-button="chat"]');

        await expect(dock).toBeVisible({ timeout: 20_000 });
        await expect(walletBtn).toBeVisible({ timeout: 20_000 });
        await expect(aiBtn).toBeVisible({ timeout: 20_000 });
        await expect(page.locator('[data-wallet-fab]')).toHaveCount(0);

        // Default position: pinned bottom: 24px, right: 16px.
        const initialBox = (await dock.boundingBox())!;
        expect(Math.round(820 - (initialBox.y + initialBox.height))).toBe(24);
        expect(Math.round(1366 - (initialBox.x + initialBox.width))).toBe(16);

        // Pointer movement <= 5px is treated as a click (opens Wallet, does not move Dock).
        const walletBtnBox = (await walletBtn.boundingBox())!;
        await page.mouse.move(walletBtnBox.x + walletBtnBox.width / 2, walletBtnBox.y + walletBtnBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(walletBtnBox.x + walletBtnBox.width / 2 - 3, walletBtnBox.y + walletBtnBox.height / 2);
        await page.mouse.up();
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'true');
        await walletBtn.click();
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'false');

        // Dragging > 5px moves horizontally only (vertical stays locked at bottom: 24px) and does not toggle Wallet.
        const grip = page.locator('[data-dock-grip]');
        const gripBox = (await grip.boundingBox())!;
        await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(gripBox.x - 320, gripBox.y - 220, { steps: 10 });
        await page.mouse.up();

        const draggedBox = (await dock.boundingBox())!;
        expect(draggedBox.x).toBeLessThan(initialBox.x - 200);
        expect(Math.round(820 - (draggedBox.y + draggedBox.height))).toBe(24);
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'false');

        // Dragging all the way past the left sidebar clamps cleanly to sidebarRight + 16px.
        const sidebarBox = (await page.locator('aside[data-sidebar]').boundingBox())!;
        const gripAfterDrag = (await grip.boundingBox())!;
        await page.mouse.move(gripAfterDrag.x + gripAfterDrag.width / 2, gripAfterDrag.y + gripAfterDrag.height / 2);
        await page.mouse.down();
        await page.mouse.move(20, gripAfterDrag.y, { steps: 10 });
        await page.mouse.up();

        const clampedBox = (await dock.boundingBox())!;
        expect(Math.round(clampedBox.x)).toBeGreaterThanOrEqual(Math.round(sidebarBox.x + sidebarBox.width + 15));

        // SPA navigation preserves the dragged X coordinate.
        await page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Trades' }).click();
        await expect(page).toHaveURL(/\/trades/, { timeout: 20_000 });
        await expect(dock).toBeVisible();
        const afterSpaBox = (await dock.boundingBox())!;
        expect(Math.abs(afterSpaBox.x - clampedBox.x)).toBeLessThanOrEqual(2);

        // Full reload resets the Dock back to default bottom-right (right: 16px).
        await page.reload({ waitUntil: 'domcontentloaded' });
        await expect(dock).toBeVisible();
        const afterReloadBox = (await dock.boundingBox())!;
        expect(Math.round(1366 - (afterReloadBox.x + afterReloadBox.width))).toBe(16);

        expect(pageErrors).toEqual([]);
    });

    test('manages wide 2-panel side-by-side + FIFO eviction, resize downgrade to last-focused, compact mutual exclusion, and mobile hide', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await stubDockBackends(page);
        await page.setViewportSize({ width: 1366, height: 820 });
        await page.goto('/posts', { waitUntil: 'domcontentloaded' });

        const dock = page.locator('[data-floating-dock]');
        const walletBtn = page.locator('[data-dock-button="wallet"]');
        const aiBtn = page.locator('[data-dock-button="chat"]');
        const walletPanel = page.locator('[data-dock-panel="wallet"]');
        const aiPanel = page.locator('[data-dock-panel="chat"]');
        const dmPanel = page.locator('[data-dock-panel="dm"]');

        await expect(walletBtn).toBeVisible({ timeout: 20_000 });
        await expect(aiBtn).toBeVisible({ timeout: 20_000 });

        // Wide (>= 1200px): open Wallet then AI -> both expanded side by side above the Dock.
        await walletBtn.click();
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'true');
        await aiBtn.click();
        await expect(aiBtn).toHaveAttribute('aria-pressed', 'true');

        await expect(walletPanel).not.toHaveAttribute('inert');
        await expect(aiPanel).not.toHaveAttribute('inert');

        const dockBox = (await dock.boundingBox())!;
        // Wait for the 280ms expand transition to settle, then verify both panels sit above the Dock
        // without overlapping each other (AI to the left of Wallet).
        await expect
            .poll(async () => {
                const wb = await walletPanel.boundingBox();
                const ab = await aiPanel.boundingBox();
                if (!wb || !ab) return false;
                return wb.y + wb.height <= dockBox.y && ab.y + ab.height <= dockBox.y && ab.x + ab.width <= wb.x;
            })
            .toBe(true);

        // Wide 3rd panel opens (1:1 DM via host CustomEvent) -> evicts earliest-opened (Wallet).
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('open-direct-message-panel', {
                    detail: { targetUserId: '0xa11ce', name: 'Alice', handle: 'alice' },
                }),
            );
        });
        await expect(dmPanel).not.toHaveAttribute('inert');
        await expect(aiPanel).not.toHaveAttribute('inert');
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'false');
        await expect(page.locator('[data-dock-button="dm"]')).toHaveAttribute('aria-pressed', 'true');

        // Focus AI panel, then resize below 1200px -> AI is retained and DM collapses to Dock.
        await aiPanel.click({ position: { x: 40, y: 24 } });
        await page.setViewportSize({ width: 1100, height: 820 });
        await expect(aiBtn).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('[data-dock-button="dm"]')).toHaveAttribute('aria-pressed', 'false');
        await expect(aiPanel).not.toHaveAttribute('inert');
        await expect(dmPanel).toHaveAttribute('inert', '');

        // Compact (< 1200px): clicking Wallet collapses AI and expands Wallet (mutual exclusion).
        await walletBtn.click();
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'true');
        await expect(aiBtn).toHaveAttribute('aria-pressed', 'false');

        // Clicking active Wallet icon again closes it back to pure Dock state.
        await walletBtn.click();
        await expect(walletBtn).toHaveAttribute('aria-pressed', 'false');

        // Mobile (< 619px): Floating Dock capsule is hidden.
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(dock).toBeHidden();

        expect(pageErrors).toEqual([]);
    });

    test('supports attaching and detaching the Wallet pane on wide screens while keeping Dock and AI floating unobstructed', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await stubDockBackends(page);
        await page.setViewportSize({ width: 1440, height: 860 });
        await page.goto('/posts', { waitUntil: 'domcontentloaded' });

        const dock = page.locator('[data-floating-dock]');
        const walletBtn = page.locator('[data-dock-button="wallet"]');
        const aiBtn = page.locator('[data-dock-button="chat"]');
        const walletPanel = page.locator('[data-dock-panel="wallet"]');
        const aiPanel = page.locator('[data-dock-panel="chat"]');
        const attachToggle = page.locator('[data-wallet-attach-toggle]');

        await expect(walletBtn).toBeVisible({ timeout: 20_000 });
        await expect(aiBtn).toBeVisible({ timeout: 20_000 });

        // Standard page defaults to floating Wallet.
        await walletBtn.click();
        await expect(walletPanel).not.toHaveAttribute('inert');
        await expect(page.locator('[data-wallet-attached]')).toHaveCount(0);
        await expect(attachToggle).toHaveAttribute('aria-label', 'Attach to side');

        // Clicking Attach pins Wallet to the far-right full-height edge, keeps the right aside visible
        // at 1440px by folding the left sidebar to compact (101px) and narrowing the aside to 288px,
        // and shifts Dock left of it.
        await attachToggle.click();
        await expect(page.locator('[data-wallet-attached]')).toHaveCount(1);
        await expect(attachToggle).toHaveAttribute('aria-label', 'Detach wallet');
        await expect(page.locator('[data-normal-aside]')).toBeVisible();
        await expect(page.locator('[data-sidebar]')).toHaveAttribute('data-sidebar-mode', 'compact');

        await aiBtn.click();
        await expect(aiPanel).not.toHaveAttribute('inert');

        await expect
            .poll(async () => {
                const db = await dock.boundingBox();
                const wb = await walletPanel.boundingBox();
                const ab = await aiPanel.boundingBox();
                const aside = await page.locator('[data-normal-aside]').boundingBox();
                const sidebar = await page.locator('[data-sidebar]').boundingBox();
                if (!db || !wb || !ab || !aside || !sidebar) return false;
                // Attached wallet sits flush right (~8px) & taller than 600px; compact sidebar (101px)
                // and narrowed aside (288px) sit strictly left of the attached wallet; Dock and floating
                // AI also sit strictly left of the attached wallet with zero overlap.
                return (
                    wb.height > 700 &&
                    Math.abs(1440 - (wb.x + wb.width) - 8) <= 2 &&
                    Math.abs(sidebar.width - 101) <= 2 &&
                    Math.abs(aside.width - 288) <= 2 &&
                    aside.x + aside.width <= wb.x - 6 &&
                    db.x + db.width <= wb.x - 10 &&
                    ab.x + ab.width <= wb.x - 10 &&
                    ab.y + ab.height <= db.y
                );
            })
            .toBe(true);

        // Clicking Detach restores Wallet as a floating window above the Dock, restores the expanded
        // sidebar and full right aside, and returns Dock to right edge.
        await attachToggle.click();
        await expect(page.locator('[data-wallet-attached]')).toHaveCount(0);
        await expect(attachToggle).toHaveAttribute('aria-label', 'Attach to side');
        await expect(page.locator('[data-normal-aside]')).toBeVisible();
        await expect(page.locator('[data-sidebar]')).toHaveAttribute('data-sidebar-mode', 'expanded');

        await expect
            .poll(async () => {
                const db = await dock.boundingBox();
                const wb = await walletPanel.boundingBox();
                if (!db || !wb) return false;
                return Math.abs(1440 - (db.x + db.width) - 16) <= 2 && wb.y + wb.height <= db.y;
            })
            .toBe(true);

        expect(pageErrors).toEqual([]);
    });

    test('auto-opens attached Wallet on Polymarket event detail and replaces the right aside until detached', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await stubDockBackends(page);
        await page.setViewportSize({ width: 1440, height: 860 });
        await page.goto(`/polymarket/event/${LONG_EVENT_SLUG}`, { waitUntil: 'domcontentloaded' });

        const walletPanel = page.locator('[data-dock-panel="wallet"]');
        const attachToggle = page.locator('[data-wallet-attach-toggle]');
        const normalAside = page.locator('[data-normal-aside]');

        await expect(page.locator('[data-wallet-attached]')).toHaveCount(1, { timeout: 20_000 });
        await expect(walletPanel).not.toHaveAttribute('inert');
        await expect(attachToggle).toHaveAttribute('aria-label', 'Detach wallet');
        await expect(normalAside).toBeHidden();

        // Even at 1920px, the event detail page keeps replacing the right aside while attached.
        await page.setViewportSize({ width: 1920, height: 1000 });
        await expect(normalAside).toBeHidden();

        // Detaching restores the right aside immediately and switches Wallet to floating mode above the Dock.
        await attachToggle.click();
        await expect(page.locator('[data-wallet-attached]')).toHaveCount(0);
        await expect(normalAside).toBeVisible();

        expect(pageErrors).toEqual([]);
    });

    test('keeps the right aside visible at >= 1382px across desktop widths when attaching Wallet on normal pages, and hides it below 1382px', async ({
        page,
    }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await stubDockBackends(page);
        await page.setViewportSize({ width: 2504, height: 1000 });
        await page.goto('/posts', { waitUntil: 'domcontentloaded' });

        const shell = page.locator('[data-app-shell]');
        const sidebar = page.locator('[data-sidebar]');
        const aside = page.locator('[data-normal-aside]');
        const walletBtn = page.locator('[data-dock-button="wallet"]');
        const walletPanel = page.locator('[data-dock-panel="wallet"]');
        const attachToggle = page.locator('[data-wallet-attach-toggle]');

        await expect(walletBtn).toBeVisible({ timeout: 20_000 });
        const centeredShellBefore = (await shell.boundingBox())!;

        await walletBtn.click();
        await attachToggle.click();
        await expect(page.locator('[data-wallet-attached]')).toHaveCount(1);

        // 2504px: stays centered with full 289px sidebar, full 384px aside visible, and clear of wallet.
        await expect(aside).toBeVisible();
        await expect(sidebar).toHaveAttribute('data-sidebar-mode', 'expanded');
        await expect
            .poll(async () => {
                const sb = await sidebar.boundingBox();
                const sh = await shell.boundingBox();
                const as = await aside.boundingBox();
                const wp = await walletPanel.boundingBox();
                if (!sb || !sh || !as || !wp) return false;
                return (
                    Math.abs(sh.x - centeredShellBefore.x) <= 2 &&
                    Math.abs(sb.x - sh.x) <= 2 &&
                    Math.abs(as.width - 384) <= 2 &&
                    as.x + as.width <= wp.x - 6
                );
            })
            .toBe(true);

        // 1920px: shifts left just enough to keep the full 1265px shell and right aside clear of wallet.
        await page.setViewportSize({ width: 1920, height: 1000 });
        await expect(aside).toBeVisible();
        await expect(sidebar).toHaveAttribute('data-sidebar-mode', 'expanded');
        await expect
            .poll(async () => {
                const sb = await sidebar.boundingBox();
                const sh = await shell.boundingBox();
                const as = await aside.boundingBox();
                const wp = await walletPanel.boundingBox();
                if (!sb || !sh || !as || !wp) return false;
                return (
                    Math.abs(sb.x - sh.x) <= 2 &&
                    Math.abs(sh.width - 1265) <= 2 &&
                    Math.abs(as.width - 384) <= 2 &&
                    as.x + as.width <= wp.x - 6
                );
            })
            .toBe(true);

        // 1600px: folds sidebar to 101px while keeping the full 384px aside visible.
        await page.setViewportSize({ width: 1600, height: 960 });
        await expect(aside).toBeVisible();
        await expect(sidebar).toHaveAttribute('data-sidebar-mode', 'compact');
        await expect
            .poll(async () => {
                const sb = await sidebar.boundingBox();
                const sh = await shell.boundingBox();
                const as = await aside.boundingBox();
                const wp = await walletPanel.boundingBox();
                if (!sb || !sh || !as || !wp) return false;
                return (
                    Math.abs(sb.x - sh.x) <= 2 &&
                    Math.abs(sb.width - 101) <= 2 &&
                    Math.abs(as.width - 384) <= 2 &&
                    as.x + as.width <= wp.x - 6
                );
            })
            .toBe(true);

        // 1280px: too narrow for three columns + attached wallet; hides the right aside until detached.
        await page.setViewportSize({ width: 1280, height: 860 });
        await expect(aside).toBeHidden();

        await attachToggle.click();
        await expect(aside).toBeVisible();

        expect(pageErrors).toEqual([]);
    });
});
