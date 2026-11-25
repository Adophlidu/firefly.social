/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { BetSettingsMenu } from '#/components/Bet/BetSettingsMenu.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import type { PolymarketAccountData } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

const mocks = vi.hoisted(() => ({ captureWalletTelemetryEvent: vi.fn(), mutate: vi.fn() }));

vi.mock('#/helpers/swap/swapAnalytics.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/swap/swapAnalytics.js')>()),
    captureWalletTelemetryEvent: mocks.captureWalletTelemetryEvent,
}));
vi.mock('#/hooks/useAutoRedeem.js', () => ({ useAutoRedeem: () => ({ mutate: mocks.mutate, isPending: false }) }));
vi.mock('#/store/fireflyEndpoint.js', () => ({ getFireflyEndpoint: vi.fn() }));

const PROXY = '0x00000000000000000000000000000000000000aa';
const ACCOUNT_QUERY_KEY = getPolymarketAccountQueryOptions().queryKey;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
const originalGetAnimations = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;

function account(autoRedeemEnabled?: boolean): PolymarketAccountData {
    return {
        address: '0x00000000000000000000000000000000000000bb',
        proxyAddress: PROXY,
        depositAddress: PROXY,
        ...(autoRedeemEnabled === undefined ? {} : { auto_redeem_enabled: autoRedeemEnabled }),
    };
}

function tree(autoRedeemEnabled: boolean | undefined) {
    return (
        <QueryClientProvider client={queryClient}>
            <I18nProvider i18n={i18n}>
                <BetSettingsMenu showExportKey autoRedeemEnabled={autoRedeemEnabled} onExportKey={vi.fn()} />
            </I18nProvider>
        </QueryClientProvider>
    );
}

/** Runs `task`, then lets the timers and animation frames it schedules fire inside the act scope. */
async function interact(task: () => void | Promise<unknown>) {
    await act(async () => {
        await task();
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
}

async function render(autoRedeemEnabled: boolean | undefined) {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    queryClient.setQueryData(ACCOUNT_QUERY_KEY, account(autoRedeemEnabled));
    await act(async () => root.render(tree(autoRedeemEnabled)));
}

function openSettings() {
    const trigger = container.querySelector<HTMLButtonElement>('button[aria-label="Settings"]');
    expect(trigger).not.toBeNull();
    return interact(() => trigger!.click());
}

function menuItems() {
    return Array.from(document.body.querySelectorAll<HTMLElement>('[role="menu"] [role="menuitem"]'));
}

function menuItem(title: string) {
    return menuItems().find((item) => item.textContent === title);
}

async function openAutoRedeemDialog() {
    await openSettings();
    await interact(() => vi.waitFor(() => expect(menuItem('Polymarket auto redeem')).not.toBeUndefined()));
    await interact(() => menuItem('Polymarket auto redeem')!.click());
    expect(dialogContent()).not.toBeNull();
}

/** The icon-only close button is named by its aria-label; the others by their text. */
function buttonName(button: HTMLElement) {
    return button.getAttribute('aria-label') ?? button.textContent;
}

/** Dialog title, then the name of every button inside it. */
function dialogContent() {
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) return null;
    return [
        dialog.querySelector('h2')?.textContent,
        ...Array.from(dialog.querySelectorAll('button')).map((x) => buttonName(x)),
    ];
}

function clickDialogButton(text: string) {
    const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find(
        (x) => buttonName(x) === text,
    );
    expect(button).not.toBeUndefined();
    return interact(() => button!.click());
}

describe('BetSettingsMenu', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.loadAndActivate({ locale: 'en', messages: {} });
        // Desktop shell (Radix Dialog); jsdom ships no matchMedia, ResizeObserver nor the Web Animations API.
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            writable: true,
            value: (query: string) => ({
                matches: true,
                media: query,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            }),
        });
        Object.defineProperty(Element.prototype, 'getAnimations', {
            configurable: true,
            writable: true,
            value: () => [],
        });
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
        vi.unstubAllGlobals();
        if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
        else Reflect.deleteProperty(window, 'matchMedia');
        if (originalGetAnimations) Object.defineProperty(Element.prototype, 'getAnimations', originalGetAnimations);
        else Reflect.deleteProperty(Element.prototype, 'getAnimations');
    });

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        mocks.captureWalletTelemetryEvent.mockReset();
        mocks.mutate.mockReset();
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('confirms with Turn On while auto redeem is off', async () => {
        await render(false);
        await openAutoRedeemDialog();

        expect(dialogContent()).toEqual(['Enable Auto Redeem', 'Close', 'Turn On']);
        expect(mocks.captureWalletTelemetryEvent).toHaveBeenCalledTimes(1);
        expect(mocks.captureWalletTelemetryEvent).toHaveBeenCalledWith(
            WalletTelemetryEventId.BETS_AUTO_REDEEM_OPEN_SUCCESS,
            {
                action: 'enable',
                proxy_wallet_address: PROXY,
            },
        );

        await clickDialogButton('Turn On');

        expect(mocks.mutate).toHaveBeenCalledWith('enable');
        expect(mocks.captureWalletTelemetryEvent).toHaveBeenLastCalledWith(
            WalletTelemetryEventId.BETS_AUTO_REDEEM_CLICK,
            {
                action: 'enable',
                proxy_wallet_address: PROXY,
            },
        );
    });

    it('keeps the open Turn On confirmation when a successful toggle flips the account flag', async () => {
        await render(false);
        await openAutoRedeemDialog();

        // useAutoRedeem's success path updates the account cache while the dialog is still open.
        await act(async () => {
            queryClient.setQueryData(ACCOUNT_QUERY_KEY, (old) => (old ? { ...old, auto_redeem_enabled: true } : old));
            root.render(tree(true));
        });

        expect(dialogContent()).toEqual(['Enable Auto Redeem', 'Close', 'Turn On']);
        expect(mocks.captureWalletTelemetryEvent).toHaveBeenCalledTimes(1);

        // The next open reads the new state.
        await clickDialogButton('Close');
        await interact(() => vi.waitFor(() => expect(dialogContent()).toBeNull()));
        await openAutoRedeemDialog();

        expect(dialogContent()).toEqual(['Disable Auto Redeem', 'Close', 'Turn Off']);
        expect(mocks.captureWalletTelemetryEvent).toHaveBeenLastCalledWith(
            WalletTelemetryEventId.BETS_AUTO_REDEEM_OPEN_SUCCESS,
            {
                action: 'disable',
                proxy_wallet_address: PROXY,
            },
        );
    });

    it('confirms with Turn Off while auto redeem is on', async () => {
        await render(true);
        await openAutoRedeemDialog();

        expect(dialogContent()).toEqual(['Disable Auto Redeem', 'Close', 'Turn Off']);

        await clickDialogButton('Turn Off');

        expect(mocks.mutate).toHaveBeenCalledWith('disable');
    });

    it('hides the auto-redeem row when the backend does not report the flag', async () => {
        await render(undefined);
        await openSettings();
        await interact(() => vi.waitFor(() => expect(menuItems()).toHaveLength(1)));

        expect(menuItems()[0].textContent).toBe('Show Polymarket private key');
        expect(dialogContent()).toBeNull();
    });
});
