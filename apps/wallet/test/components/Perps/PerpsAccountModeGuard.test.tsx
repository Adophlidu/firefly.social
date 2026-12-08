/// @vitest-environment jsdom

import { resolvePerpsBuilderFee } from '@dimensiondev/perps-core';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsAccountModeGuard, usePerpsAccountMode } from '#/components/Perps/PerpsAccountModeGuard.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

const mocks = vi.hoisted(() => ({
    userAbstraction: vi.fn(),
    clearinghouseState: vi.fn(),
    spotClearinghouseState: vi.fn(),
    capturePerpsWalletEvent: vi.fn(),
    feeConfig: vi.fn(),
}));

vi.mock('@dimensiondev/perps-react', () => ({
    usePerpsClient: () => ({ info: {}, subscriptions: {} }),
    perpsQueryKeys: { all: ['perps'] as const },
    perpsUserAbstractionQueryOptions: (_client: unknown, address: string) => ({
        queryKey: ['perps', 'user-abstraction', address],
        queryFn: () => mocks.userAbstraction(),
    }),
    perpsAccountQueryOptions: (_client: unknown, address: string) => ({
        queryKey: ['perps', 'account', address],
        queryFn: () => mocks.clearinghouseState(),
    }),
    perpsSpotAccountQueryOptions: (_client: unknown, address: string) => ({
        queryKey: ['perps', 'spot-account', address],
        queryFn: () => mocks.spotClearinghouseState(),
    }),
    perpsMaxBuilderFeeQueryOptions: (_client: unknown, address: string) => ({
        queryKey: ['perps', 'max-builder-fee', address],
        queryFn: () => Promise.resolve(0),
    }),
}));
vi.mock('#/components/Perps/PerpsFundingGuide.js', () => ({
    PerpsFundingGuide: () => <div>FUNDING-GUIDE</div>,
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: vi.fn() }));
vi.mock('#/helpers/perpsTelemetry.js', () => ({
    capturePerpsWalletEvent: mocks.capturePerpsWalletEvent,
    capturePerpsWalletEventAndWait: vi.fn(),
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({ withSkipPinCodeCheck: (fn: () => unknown) => fn() }));
vi.mock('#/hooks/perps/usePerpsWalletClient.js', () => ({
    usePerpsWalletClient: () => ({ data: {}, error: null, refetch: vi.fn() }),
}));
vi.mock('#/hooks/perps/usePrefetchPerpsAccountGate.js', () => ({ usePrefetchPerpsAccountGate: vi.fn() }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedEvmWalletContext: () => ({ address: '0x0000000000000000000000000000000000000001', isLoading: false }),
}));
vi.mock('#/hooks/useTotalBalance.js', () => ({
    useTotalBalance: () => ({ data: '100' }),
}));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({
        total: '0',
        perAccount: { tokens: '0', predictions: '0', perps: '0' },
        withdrawable: { tokens: '0', predictions: '0', perps: '0' },
        isLoading: false,
        loading: { tokens: false, predictions: false, perps: false },
        hasError: { tokens: false, predictions: false, perps: false },
        activated: { tokens: true, predictions: false, perps: false },
    }),
}));
// No builder in the config unless a test sets one: the builder-fee check stays off by default.
vi.mock('#/queries/perpsFeeConfigQueryOptions.js', () => ({
    perpsFeeConfigQueryOptions: () => ({
        queryKey: ['perps', 'fee-config'],
        queryFn: async () => mocks.feeConfig(),
    }),
}));

i18n.load('en', {});
i18n.activate('en');

const CHILDREN_MARKER = 'ACCOUNT-PAGE';

function ChildrenProbe() {
    const { isChecking, requirement, pendingBuilderFee } = usePerpsAccountMode();
    return (
        <main>
            {CHILDREN_MARKER}
            {pendingBuilderFee ? <span>PENDING-FEE:{pendingBuilderFee.feeRate}</span> : null}
            <span data-testid="mode-state">
                {isChecking ? 'checking' : 'settled'}:{requirement}
            </span>
        </main>
    );
}

interface RenderOptions {
    background?: boolean;
    allowUnfunded?: boolean;
    deferBuilderFee?: boolean;
}

let container: HTMLDivElement | null = null;
let root: Root | null = null;

async function renderGuard({ background, allowUnfunded, deferBuilderFee }: RenderOptions = {}) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
        root?.render(
            <QueryClientProvider client={queryClient}>
                <I18nProvider i18n={i18n}>
                    <PerpsAccountModeGuard
                        background={background}
                        allowUnfunded={allowUnfunded}
                        deferBuilderFee={deferBuilderFee}
                    >
                        <ChildrenProbe />
                    </PerpsAccountModeGuard>
                </I18nProvider>
            </QueryClientProvider>,
        );
    });
    // Let the queries resolve and the guard re-render off the settled state.
    for (let flush = 0; flush < 5; flush += 1) await act(async () => {});
    return container;
}

function text() {
    return container?.textContent ?? '';
}

/** Queries settle outside act's render pass; poll the mounted markup for the settled state. */
async function waitForText(match: (content: string) => boolean) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (match(text())) return;
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
        });
    }
    throw new Error(`Timed out waiting for the guard to settle; last text: ${text()}`);
}

describe('PerpsAccountModeGuard', () => {
    beforeEach(() => {
        mocks.userAbstraction.mockReset();
        mocks.clearinghouseState.mockReset();
        mocks.spotClearinghouseState.mockReset();
        mocks.capturePerpsWalletEvent.mockReset();
        mocks.feeConfig.mockReset();
        mocks.feeConfig.mockResolvedValue({});
    });

    afterEach(() => {
        act(() => root?.unmount());
        container?.remove();
        container = null;
        root = null;
    });

    it('blocks the page behind the loader while checks run (default mode)', async () => {
        mocks.userAbstraction.mockReturnValue(new Promise(() => {}));

        await renderGuard();

        expect(text()).toContain('Checking account mode…');
        expect(text()).not.toContain(CHILDREN_MARKER);
    });

    it('renders the children while checks run in background mode', async () => {
        mocks.userAbstraction.mockReturnValue(new Promise(() => {}));

        await renderGuard({ background: true });

        expect(text()).toContain(CHILDREN_MARKER);
        expect(text()).not.toContain('Checking account mode…');
        expect(text()).toContain('checking:loading');
    });

    it('renders the children for an unfunded account when allowed', async () => {
        mocks.userAbstraction.mockResolvedValue('default');
        mocks.clearinghouseState.mockResolvedValue({ marginSummary: { accountValue: '0' }, withdrawable: '0' });
        mocks.spotClearinghouseState.mockResolvedValue({ balances: [] });

        await renderGuard({ background: true, allowUnfunded: true });
        await waitForText((content) => content.includes('settled:'));

        expect(text()).toContain(CHILDREN_MARKER);
        expect(text()).not.toContain('FUNDING-GUIDE');
        expect(text()).toContain('settled:needs-funding');
    });

    it('takes the page over with the funding guide for an unfunded account without the exemption', async () => {
        mocks.userAbstraction.mockResolvedValue('default');
        mocks.clearinghouseState.mockResolvedValue({ marginSummary: { accountValue: '0' }, withdrawable: '0' });
        mocks.spotClearinghouseState.mockResolvedValue({ balances: [] });

        await renderGuard({ background: true });
        await waitForText((content) => content.includes('FUNDING-GUIDE'));

        expect(text()).not.toContain(CHILDREN_MARKER);
    });

    it('reports how long the checks took once they settle', async () => {
        mocks.userAbstraction.mockResolvedValue('unifiedAccount');

        await renderGuard({ background: true });
        await waitForText((content) => content.includes('settled:'));

        expect(text()).toContain(CHILDREN_MARKER);
        expect(mocks.capturePerpsWalletEvent).toHaveBeenCalledWith(
            WalletTelemetryEventId.PERPS_ACCOUNT_MODE_RESOLVED,
            expect.objectContaining({ requirement: 'allowed' }),
        );
    });

    describe('with an unapproved service fee', () => {
        beforeEach(() => {
            mocks.userAbstraction.mockResolvedValue('unifiedAccount');
            mocks.feeConfig.mockResolvedValue({
                builder: resolvePerpsBuilderFee('0x0dc7de089e145ecd11f2388efac04ce54d5b054e', 50),
            });
        });

        it('stops at the approval screen by default', async () => {
            await renderGuard({ background: true });
            await waitForText((content) => content.includes('Approve service fee'));

            expect(text()).not.toContain(CHILDREN_MARKER);
        });

        it('renders the children and hands them the approval when deferred', async () => {
            await renderGuard({ background: true, deferBuilderFee: true });
            await waitForText((content) => content.includes('PENDING-FEE:'));

            expect(text()).toContain(CHILDREN_MARKER);
            expect(text()).toContain('PENDING-FEE:0.05%');
            expect(text()).not.toContain('Approve service fee');
        });
    });
});
