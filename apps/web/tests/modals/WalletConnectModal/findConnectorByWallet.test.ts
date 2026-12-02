import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    activeChain: 'solana' as string | undefined,
    getConnector: vi.fn(),
}));

vi.mock('@reown/appkit-controllers', () => ({
    ChainController: {
        state: {
            get activeChain() {
                return mocks.activeChain;
            },
        },
    },
    ConnectorController: {
        getConnector: mocks.getConnector,
    },
}));

const { findConnectorByWallet } = await import('#/modals/WalletConnectModal/findConnectorByWallet.js');

describe('findConnectorByWallet', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.activeChain = 'solana';
    });

    test('prefers explicit chainNamespace over CoreChainController.state.activeChain', () => {
        const evmConnector = { id: 'metamask', chain: 'eip155' };
        mocks.getConnector.mockReturnValueOnce(evmConnector);

        const result = findConnectorByWallet({ id: 'metamask' }, 'eip155');

        expect(mocks.getConnector).toHaveBeenCalledWith({ id: 'metamask', namespace: 'eip155' });
        expect(result).toBe(evmConnector);
    });

    test('falls back to CoreChainController.state.activeChain when chainNamespace is omitted', () => {
        const solConnector = { id: 'phantom', chain: 'solana' };
        mocks.getConnector.mockReturnValueOnce(solConnector);

        const result = findConnectorByWallet({ id: 'phantom' });

        expect(mocks.getConnector).toHaveBeenCalledWith({ id: 'phantom', namespace: 'solana' });
        expect(result).toBe(solConnector);
    });

    test('returns undefined when neither chainNamespace nor activeChain is available', () => {
        mocks.activeChain = undefined;

        const result = findConnectorByWallet({ id: 'phantom' });

        expect(mocks.getConnector).not.toHaveBeenCalled();
        expect(result).toBeUndefined();
    });
});
