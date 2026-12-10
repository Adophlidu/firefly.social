// @vitest-environment jsdom

import { IframeBridgeMethod, type PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import type { OrderSuccessResponse } from '@nktkas/hyperliquid/api/exchange';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsOrderIntentPage } from '#/components/Perps/PerpsOrderIntentPage.js';

interface MutationCallbacks {
    onMutate(): Promise<{ requestId: string; address: string } | undefined>;
    onSuccess(
        result: { response: OrderSuccessResponse; orderNotifications: PerpsOrderNotificationResult[] },
        variables: undefined,
        context: { requestId: string; address: string } | undefined,
    ): Promise<void>;
    onError(error: Error, variables: undefined, context: { requestId: string; address: string } | undefined): void;
}

const mocks = vi.hoisted(() => ({
    mutations: [] as MutationCallbacks[],
    request: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(true),
    navigate: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: mocks.request },
}));
vi.mock('@dimensiondev/utils/isRunningInIframe', () => ({ isRunningInIframe: () => true }));
vi.mock('@dimensiondev/perps-react', () => ({
    usePerpsClient: () => ({}),
    perpsAccountQueryOptions: () => ({}),
    perpsOpenOrdersQueryOptions: () => ({}),
}));
vi.mock('@tanstack/react-query', () => ({
    queryOptions: (options: unknown) => options,
    useQuery: () => ({ data: undefined }),
    useMutation: (options: MutationCallbacks) => {
        mocks.mutations.push(options);
        return { isPending: false, mutate: vi.fn() };
    },
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/hooks/perps/usePerpsWalletClient.js', () => ({ usePerpsWalletClient: () => ({}) }));
vi.mock('#/components/Perps/usePerpsMarketData.js', () => ({
    usePerpsMarketData: () => ({ rawCoin: 'BTC', dex: '', coinInfo: undefined }),
}));
const accountMode = vi.hoisted(() => ({ isChecking: false }));
vi.mock('#/components/Perps/PerpsAccountModeGuard.js', () => ({
    usePerpsAccountMode: () => ({ isChecking: accountMode.isChecking, requirement: 'allowed' as const }),
}));
vi.mock('#/components/Perps/PerpsPoweredBy.js', () => ({ PerpsPoweredBy: () => null }));
vi.mock('#/components/Perps/usePerpsAccountValueStream.js', () => ({ usePerpsAccountValueStream: vi.fn() }));
vi.mock('#/components/Perps/useUnifiedCrossMargin.js', () => ({
    useUnifiedCrossMargin: () => ({ accountValue: '100', maintenanceMargin: '0' }),
}));
vi.mock('#/components/ui/drawer.js', () => ({ Drawer: () => null, DrawerContent: () => null }));
vi.mock('#/helpers/closeFireflyWallet.js', () => ({ closeFireflyWallet: mocks.close }));
vi.mock('#/helpers/perpsFavoriteSync.js', () => ({ subscribeToPerpsFavoriteChanges: vi.fn() }));
vi.mock('#/helpers/perpsTelemetry.js', () => ({
    capturePerpsWalletEvent: vi.fn(),
    capturePerpsWalletEventAndWait: vi.fn(),
    formatPerpsTelemetryToken: () => 'BTC',
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({ withSkipPinCodeCheck: vi.fn() }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useCachedEvmAddress: () => '0x1111111111111111111111111111111111111111',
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
vi.mock('#/hooks/useGeoblock.js', () => ({ useIsPerpsBlocked: () => ({ isBlocked: false, isLoading: false }) }));
vi.mock('#/store/fireflyEndpoint.js', () => ({ getFireflyEndpoint: vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeAllSnackbars: vi.fn(),
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));

i18n.load('en', {});
i18n.activate('en');

function renderOrder() {
    renderToStaticMarkup(
        createElement(
            I18nProvider,
            { i18n },
            createElement(PerpsOrderIntentPage, {
                coin: 'BTC',
                direction: 'buy',
                orderType: 'limit',
                initialLimitPrice: '100',
            }),
        ),
    );
    return mocks.mutations.at(-1)!;
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.mutations = [];
    // The wallet changes its memory router while the iframe URL stays at the entry point.
    window.history.replaceState({}, '', '/wallet-iframe');
});

describe('order receipts from the wallet memory route', () => {
    it('publishes the successful limit order before closing the wallet', async () => {
        const mutation = renderOrder();
        const context = await mutation.onMutate();
        await mutation.onSuccess(
            {
                response: { status: 'ok', response: { type: 'order', data: { statuses: [{ resting: { oid: 42 } }] } } },
                orderNotifications: [{ orderId: 42, status: 'open' }],
            },
            undefined,
            context,
        );
        expect(mocks.request).toHaveBeenCalledWith(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
            type: 'PERPS_MUTATION_SETTLED',
            data: expect.objectContaining({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'place-order',
                status: 'success',
                coin: 'BTC',
                requestId: context?.requestId,
                address: context?.address,
                orderOutcome: 'resting',
                orderNotifications: [{ orderId: 42, status: 'open' }],
            }),
        });
        expect(mocks.request.mock.invocationCallOrder.at(-1)).toBeLessThan(mocks.close.mock.invocationCallOrder[0]);
    });

    it('publishes failure so the host can release pending stream events', async () => {
        const mutation = renderOrder();
        const context = await mutation.onMutate();
        mutation.onError(new Error('Insufficient margin.'), undefined, context);
        expect(mocks.request).toHaveBeenCalledWith(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
            type: 'PERPS_MUTATION_SETTLED',
            data: expect.objectContaining({
                operation: 'place-order',
                status: 'failed',
                requestId: context?.requestId,
            }),
        });
        expect(mocks.close).not.toHaveBeenCalled();
    });
});
