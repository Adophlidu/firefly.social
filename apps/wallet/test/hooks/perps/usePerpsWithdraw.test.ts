// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type PerpsWithdrawParams, usePerpsWithdraw } from '#/hooks/perps/usePerpsWithdraw.js';

const mocks = vi.hoisted(() => ({
    execute: vi.fn(),
    pinCodeHash: undefined as string | undefined,
    waitForStatus: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: vi.fn() }));
vi.mock('#/helpers/waitForPerpsWithdrawStatus.js', () => ({ waitForPerpsWithdrawStatus: mocks.waitForStatus }));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: (callback: (hash?: string) => Promise<unknown>) => callback(mocks.pinCodeHash),
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ perpsWithdrawExecute: mocks.execute }),
}));

type MutationOptions = { mutationFn: (params: PerpsWithdrawParams) => Promise<unknown> };

const PARAMS: PerpsWithdrawParams = {
    amount: '10',
    destinationChainId: 42161,
    destinationCurrency: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
};

describe('usePerpsWithdraw', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.pinCodeHash = undefined;
        mocks.execute.mockResolvedValue({ requestId: '0xreq', address: '0x1' });
        mocks.waitForStatus.mockResolvedValue({ status: 'success' });
    });

    it('sends the PIN hash with the submit when the user has a PIN', async () => {
        mocks.pinCodeHash = 'hash';
        const { mutationFn } = usePerpsWithdraw() as unknown as MutationOptions;

        await mutationFn(PARAMS);

        expect(mocks.execute).toHaveBeenCalledWith(
            expect.objectContaining({ amount: '1000000000', privy_code_hash: 'hash' }),
        );
    });

    it('submits without a PIN hash when the user has no PIN', async () => {
        const { mutationFn } = usePerpsWithdraw() as unknown as MutationOptions;

        await mutationFn(PARAMS);

        expect(mocks.execute).toHaveBeenCalledWith(expect.not.objectContaining({ privy_code_hash: expect.anything() }));
    });

    it('reports a delayed withdraw to the caller', async () => {
        mocks.waitForStatus.mockResolvedValue({ status: 'pending', relayStatus: 'delayed' });
        const onDelayed = vi.fn();
        const { mutationFn } = usePerpsWithdraw() as unknown as MutationOptions;

        await mutationFn({ ...PARAMS, onDelayed });

        expect(onDelayed).toHaveBeenCalledWith({ status: 'pending', relayStatus: 'delayed' });
    });
});
