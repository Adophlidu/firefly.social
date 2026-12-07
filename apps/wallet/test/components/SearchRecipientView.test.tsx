/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchRecipientView } from '#/components/SendTransactionModal/SearchRecipientView.js';
import type { FormValues } from '#/components/SendTransactionModal/types.js';

const INDEXED = '0x1111111111111111111111111111111111111111';
const ONCHAIN = '0x2222222222222222222222222222222222222222';

const mocks = vi.hoisted(() => ({
    keyword: '',
    navigate: vi.fn(),
    lookupRealtime: vi.fn(),
    searchIdentity: vi.fn(),
}));

vi.mock('@dimensiondev/ui/LoadErrorFallback', () => ({
    LoadErrorFallback: ({ onRetry }: { onRetry: () => void }) =>
        createElement('button', { type: 'button', onClick: onRetry }, 'Retry'),
}));
vi.mock('@tanstack/react-router', () => ({
    Navigate: () => null,
    useLocation: () => ({ search: { keyword: mocks.keyword } }),
    useRouter: () => ({ navigate: mocks.navigate }),
}));
vi.mock('#/components/SendTransactionModal/types.js', () => ({
    RoutePath: { Amount: '/send/amount', SelectToken: '/send/tokens' },
    useSendStepSearch: () => ({}),
    useSendToken: () => ({ account: 'tokens' }),
}));
vi.mock('#/components/SendTransactionModal/SelectWalletSheet.js', () => ({ SelectWalletSheet: () => null }));
vi.mock('#/components/SendTransactionModal/RecipientItem.js', () => ({
    RecipientItem: ({ ens, address }: { ens?: string; address: string }) => `${ens} ${address}`,
}));
vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: ({
        queryResult,
        VirtualListProps,
    }: {
        queryResult: { data: unknown[] };
        VirtualListProps: { itemContent: (index: number, item: unknown) => ReactNode };
    }) => queryResult.data.map((item, index) => VirtualListProps.itemContent(index, item)),
}));
vi.mock('#/helpers/swap/swapAnalytics.js', () => ({
    captureWalletTelemetryEvent: vi.fn(),
    WalletTelemetryEventId: {},
}));
vi.mock('#/hooks/useRecentRecipients.js', () => ({
    filterRecipientsByNetwork: () => [],
    useRecentRecipients: () => [],
}));
vi.mock('#/providers/firefly/getAllPlatformProfileFromFirefly.js', () => ({
    getAllPlatformProfileFromFirefly: vi.fn(),
}));
vi.mock('#/providers/firefly/worker.js', () => ({
    fireflyWorkerEndpoint: { lookupRealtime: mocks.lookupRealtime },
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ searchIdentity: mocks.searchIdentity }),
}));

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;
let form: UseFormReturn<FormValues>;

function Harness() {
    form = useForm<FormValues>({
        defaultValues: { to: '', token: { networkType: NetworkType.Ethereum, chainId: 1 } } as FormValues,
    });
    return createElement(FormProvider, { ...form, children: createElement(SearchRecipientView) });
}

function render(keyword: string) {
    mocks.keyword = keyword;
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
    act(() => {
        root.render(
            createElement(
                I18nProvider,
                { i18n },
                createElement(QueryClientProvider, { client }, createElement(Harness)),
            ),
        );
    });
}

async function waitForText(text: string) {
    await vi.waitFor(async () => {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 10));
        });
        expect(container.textContent).toContain(text);
    }, 3000);
}

function clickRow(text: string) {
    const row = [...container.querySelectorAll<HTMLElement>('[role="button"]')].find((x) =>
        x.textContent?.includes(text),
    );
    act(() => row!.click());
}

beforeEach(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.activate('en');
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    mocks.searchIdentity.mockResolvedValue({
        list: [{ ens: [{ platform: 'ens', handle: 'alice.eth', hit: true, resolved_address: INDEXED }] }],
    });
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.resetAllMocks();
});

describe('SearchRecipientView ENS recipients', () => {
    it('sends a typed ENS name to its onchain address without asking the search index', async () => {
        mocks.lookupRealtime.mockResolvedValue(ONCHAIN);
        render('alice.eth');

        await waitForText(ONCHAIN);
        clickRow(ONCHAIN);

        expect(form.getValues('to')).toBe(ONCHAIN);
        expect(mocks.searchIdentity).not.toHaveBeenCalled();
    });

    it('resolves an ENS search result onchain before it can be picked', async () => {
        mocks.lookupRealtime.mockResolvedValue(ONCHAIN);
        render('alice');

        await waitForText(INDEXED);
        clickRow(INDEXED);
        expect(form.getValues('to')).toBe('');
        expect(mocks.navigate).not.toHaveBeenCalled();

        await waitForText(ONCHAIN);
        expect(container.textContent).not.toContain(INDEXED);
        clickRow(ONCHAIN);
        expect(form.getValues('to')).toBe(ONCHAIN);
    });

    it('offers no recipient when the lookup fails, until a retry succeeds', async () => {
        mocks.lookupRealtime.mockRejectedValue(new Error('down'));
        render('alice.eth');

        await waitForText('Retry');
        expect(container.querySelector('[role="button"]')).toBeNull();
        expect(mocks.searchIdentity).not.toHaveBeenCalled();

        mocks.lookupRealtime.mockResolvedValue(ONCHAIN);
        const retry = [...container.querySelectorAll('button')].find((x) => x.textContent === 'Retry');
        act(() => retry!.click());
        await waitForText(ONCHAIN);
    });
});
