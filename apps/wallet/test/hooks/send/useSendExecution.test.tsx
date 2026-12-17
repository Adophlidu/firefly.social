// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TransactionStatusUncertainError } from '#/constants/error.js';
import { useSendExecution } from '#/hooks/send/useSendExecution.js';
import type { Token } from '#/providers/types/Transfer.js';

import { mount } from '../../components/Cards/render.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    runSendLegs: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/components/SendTransactionModal/types.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/components/SendTransactionModal/types.js')>()),
    useSendStepSearch: () => ({ account: 'perps' }),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
    enqueueErrorMessage: mocks.enqueueErrorMessage,
}));
vi.mock('#/helpers/send/runSendLegs.js', () => ({ runSendLegs: mocks.runSendLegs }));
vi.mock('#/helpers/send/sendTelemetry.js', () => ({ captureSendCall: vi.fn(), captureSendSuccess: vi.fn() }));
vi.mock('#/hooks/send/useSendOnChainTransfer.js', () => ({ useSendOnChainTransfer: () => vi.fn() }));
vi.mock('#/hooks/transfer/accounts/usePerpsTransferAccount.js', () => ({
    usePerpsTransferLegs: () => ({ isPending: false }),
}));
vi.mock('#/hooks/transfer/accounts/usePredictionsTransferAccount.js', () => ({
    usePredictionsTransferLegs: () => ({ isPending: false }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1', solanaAddress: 'sol' }),
}));
vi.mock('#/hooks/useRecentRecipients.js', () => ({ recordRecentRecipient: vi.fn() }));
vi.mock('#/providers/solana/getTokenBalance.js', () => ({ getTokenBalance: vi.fn() }));
vi.mock('#/queries/firefly/getPolymarketAccountQueryOptions.js', () => ({
    getPolymarketAccountQueryOptions: () => ({ queryKey: ['pm'] }),
}));

const USDC: Token = {
    id: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
    chainId: 137,
    decimals: 6,
    symbol: 'USDC',
    name: 'USDC',
    networkType: NetworkType.Ethereum,
} as Token;

let view: ReturnType<typeof mount> | undefined;

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

describe('useSendExecution', () => {
    it('shows an unconfirmed warning instead of claiming funds are safe when leg B status is uncertain', async () => {
        mocks.runSendLegs.mockResolvedValue({
            kind: 'transfer-failed-after-withdraw',
            error: new TransactionStatusUncertainError('operation was aborted due to timeout'),
        });

        let execute!: ReturnType<typeof useSendExecution>['execute'];
        function Harness() {
            execute = useSendExecution({ account: 'perps', token: USDC, amount: '10' }).execute;
            return null;
        }

        view = mount(createElement(Harness));
        await act(async () => {
            execute({ token: USDC, to: '0x2', amount: '10' }, '10');
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.enqueueErrorMessage).toHaveBeenCalledTimes(1);
        expect(mocks.enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });
});
