// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { NullComponent, PassthroughComponent } from '@tests/fixtures/components.js';

import type { PerpsActivity } from '#/providers/types/Firefly.js';

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }),
}));
vi.mock('@dimensiondev/assets/brands/hyperliquid.svg', () => ({ default: NullComponent }));
vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('@dimensiondev/perps-core/utils', () => ({
    resolvePerpsMarketIconBackground: () => 'transparent',
    resolvePerpsMarketIconUrl: (coin: string) => `https://example.com/${coin}.png`,
}));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: NullComponent }));
vi.mock('@dimensiondev/ui/ClickableArea', () => ({
    ClickableArea: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));
vi.mock('@dimensiondev/ui/DisableScrollRestore', () => ({ useDisableScrollRestore: () => false }));
vi.mock('@dimensiondev/ui/ShareButtonWithAnimation', () => ({
    ShareButtonWithAnimationContext: PassthroughComponent,
}));
vi.mock('framer-motion', () => ({
    motion: {
        article: ({
            animate: _animate,
            children,
            exit: _exit,
            initial: _initial,
            ...props
        }: HTMLAttributes<HTMLElement> & {
            animate?: unknown;
            exit?: unknown;
            initial?: unknown;
        }) => createElement('article', props, children),
    },
}));
vi.mock('#/components/Image.js', () => ({
    Image: ({ alt }: { alt: string }) => createElement('img', { alt }),
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children?: ReactNode; href: string }) => createElement('a', { href }, children),
}));
vi.mock('#/components/Perps/PerpsActions.js', () => ({ PerpsActions: NullComponent }));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: NullComponent }));
vi.mock('#/components/WalletBaseMoreAction.js', () => ({ WalletBaseMoreAction: NullComponent }));
vi.mock('#/helpers/getEnsNameFromDisplayInfo.js', () => ({ getEnsNameFromDisplayInfo: () => null }));
vi.mock('#/helpers/getProfileUrl.js', () => ({ getProfileUrl: () => '/profile' }));
vi.mock('#/helpers/resolveTraderInfoForPerpsActivity.js', () => ({
    resolvePerpsActivityTraderInfo: () => ({ displayName: 'trader', avatarUrl: '' }),
}));
vi.mock('#/helpers/stopEvent.js', () => ({ stopPropagation: vi.fn() }));
vi.mock('#/providers/telemetry/capturePerpsEvent.js', () => ({ resolvePerpsMarketSource: () => undefined }));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: { use: { setScrollIndex: () => vi.fn() } },
}));

import { PerpsActivityItem } from '#/components/Perps/PerpsActivityItem.js';

function createActivity(overrides: Partial<PerpsActivity> = {}): PerpsActivity {
    return {
        tx_key: 'tx',
        hash: '0xhash',
        owner: '0x1111111111111111111111111111111111111111',
        wallet: '0x1111111111111111111111111111111111111111',
        coin: 'BTC',
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        pos_before: '0',
        net_sz: '1',
        crossed: 1,
        total_sz: '1',
        avg_px: '62331',
        notional: '500.2',
        leverage_setting: '10.00',
        fee: '0',
        closed_pnl: '0',
        fill_count: 1,
        order_count: 1,
        event_at: 1700000000,
        timestamp: '1700000000',
        like_count: 0,
        is_like: false,
        ...overrides,
    };
}

function renderRow(activity: PerpsActivity) {
    const { container } = render(createElement(PerpsActivityItem, { activity }));
    const row = container.querySelector('[data-testid="perps-activity-summary"]');
    expect(row).not.toBeNull();
    return row!;
}

afterEach(cleanup);

describe('PerpsActivityItem', () => {
    test.each([
        ['Open', 'Open Long', 'Opened', '10x Long'],
        ['Close', 'Close Short', 'Closed', '10x Short'],
        ['Increased', 'Open Long', 'Increased', '10x Long'],
        ['Reduced', 'Close Short', 'Reduced', '10x Short'],
    ])('renders the %s action as one sentence', (action, dir, label, position) => {
        const row = renderRow(createActivity({ action, dir }));

        expect(screen.getByText(label)).toBeTruthy();
        expect(row.textContent).toBe(`${label}${position} BTC worth $500.20 at $62,331`);
    });

    test('renders a reversal with the from and to directions', () => {
        const row = renderRow(createActivity({ action: 'Flip', dir: 'Open Long', pos_before: '-1', net_sz: '3' }));

        expect(screen.getByText('Reversed')).toBeTruthy();
        expect(row.textContent).toBe('ReversedShort→10x Long BTC worth $500.20 at $62,331');
    });

    test('omits the leverage prefix when the setting is unavailable', () => {
        const row = renderRow(createActivity({ leverage_setting: '' }));

        expect(row.textContent).toBe('OpenedLong BTC worth $500.20 at $62,331');
    });

    test('uses regular weight and the main text colour for every piece of the sentence', () => {
        const row = renderRow(createActivity());

        expect(row.querySelector('.font-semibold, .font-medium, .font-bold, .text-second')).toBeNull();
        expect(screen.getByText('Opened').className).toContain('font-normal');
    });
});
