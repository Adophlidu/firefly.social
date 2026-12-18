import { describe, expect, it, vi } from 'vitest';

import {
    RelayBridgeFailedError,
    resolveRelayBridgeOutcome,
    waitForRelayBridgeStatus,
    waitForRelayBridgeSubmission,
} from '#/helpers/swap/waitForRelayBridgeStatus.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { RelayBridgeStatus } from '#/providers/swap/types.js';

const HASH = '0xAbC0000000000000000000000000000000000000000000000000000000000001';
const REQUEST_ID = '0x1111111111111111111111111111111111111111111111111111111111111111';

function withStatus(status: string, extra?: Partial<RelayBridgeStatus>): RelayBridgeStatus {
    return { status, inTxHashes: [HASH.toLowerCase()], txHashes: [], ...extra };
}

function createEndpoint(getRelayBridgeStatus: ReturnType<typeof vi.fn>) {
    return { getRelayBridgeStatus } as unknown as SwapEndpoint;
}

describe('resolveRelayBridgeOutcome', () => {
    it('stays pending until Relay links the request to the sent transaction', () => {
        expect(resolveRelayBridgeOutcome(withStatus('success', { inTxHashes: [] }), HASH)).toBe('pending');
        expect(resolveRelayBridgeOutcome(withStatus('success', { inTxHashes: ['0xother'] }), HASH)).toBe('pending');
    });

    it('matches EVM hashes case-insensitively and Solana signatures exactly', () => {
        expect(resolveRelayBridgeOutcome(withStatus('success'), HASH)).toBe('success');
        expect(resolveRelayBridgeOutcome(withStatus('success', { inTxHashes: ['5Sig'] }), '5Sig')).toBe('success');
        expect(resolveRelayBridgeOutcome(withStatus('success', { inTxHashes: ['5sig'] }), '5Sig')).toBe('pending');
    });

    it('treats a refund as failed, and a failure only once it carries a refund error', () => {
        expect(resolveRelayBridgeOutcome(withStatus('refund'), HASH)).toBe('failed');
        expect(resolveRelayBridgeOutcome(withStatus('failure'), HASH)).toBe('pending');
        expect(resolveRelayBridgeOutcome(withStatus('failure', { refundFailReason: 'N/A' }), HASH)).toBe('pending');
        expect(resolveRelayBridgeOutcome(withStatus('failure', { refundFailReason: 'REFUND_FAILED' }), HASH)).toBe(
            'failed',
        );
    });

    it('keeps polling on in-flight and unknown statuses', () => {
        for (const status of ['waiting', 'depositing', 'pending', 'submitted', 'delayed', 'unknown']) {
            expect(resolveRelayBridgeOutcome(withStatus(status), HASH)).toBe('pending');
        }
    });
});

describe('waitForRelayBridgeStatus', () => {
    it('resolves true once the destination chain is filled', async () => {
        const getStatus = vi
            .fn()
            .mockResolvedValueOnce(withStatus('waiting', { inTxHashes: [] }))
            .mockResolvedValueOnce(withStatus('pending'))
            .mockResolvedValueOnce(withStatus('success'));

        await expect(
            waitForRelayBridgeStatus(createEndpoint(getStatus), REQUEST_ID, HASH, { interval: 0 }),
        ).resolves.toBe(true);
        expect(getStatus).toHaveBeenCalledTimes(3);
        expect(getStatus).toHaveBeenCalledWith(REQUEST_ID);
    });

    it('throws on a refund', async () => {
        const getStatus = vi.fn().mockResolvedValue(withStatus('refund'));

        await expect(
            waitForRelayBridgeStatus(createEndpoint(getStatus), REQUEST_ID, HASH, { interval: 0 }),
        ).rejects.toBeInstanceOf(RelayBridgeFailedError);
    });

    it('treats request errors and empty responses as pending', async () => {
        const getStatus = vi
            .fn()
            .mockRejectedValueOnce(new Error('429'))
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce(withStatus('success'));

        await expect(
            waitForRelayBridgeStatus(createEndpoint(getStatus), REQUEST_ID, HASH, { interval: 0 }),
        ).resolves.toBe(true);
    });

    it('resolves false when the status is still unknown after the budget', async () => {
        const getStatus = vi.fn().mockResolvedValue(withStatus('pending'));

        await expect(
            waitForRelayBridgeStatus(createEndpoint(getStatus), REQUEST_ID, HASH, { interval: 0, times: 3 }),
        ).resolves.toBe(false);
        expect(getStatus).toHaveBeenCalledTimes(3);
    });
});

describe('waitForRelayBridgeSubmission', () => {
    it('recovers the origin hash once Relay indexes the broadcast transaction', async () => {
        const settled = withStatus('success');
        const getStatus = vi
            .fn()
            .mockRejectedValueOnce(new Error('429'))
            .mockResolvedValueOnce(withStatus('waiting', { inTxHashes: [] }))
            .mockResolvedValueOnce(settled);

        await expect(
            waitForRelayBridgeSubmission(createEndpoint(getStatus), REQUEST_ID, { interval: 0, times: 4 }),
        ).resolves.toEqual({ hash: HASH.toLowerCase(), status: settled });
        expect(getStatus).toHaveBeenCalledTimes(3);
    });

    it('returns a terminal refund status even when Relay omits inTxHashes', async () => {
        const refunded = withStatus('refund', { inTxHashes: [] });
        const getStatus = vi.fn().mockResolvedValue(refunded);

        await expect(
            waitForRelayBridgeSubmission(createEndpoint(getStatus), REQUEST_ID, { interval: 0, times: 3 }),
        ).resolves.toEqual({ status: refunded });
        expect(getStatus).toHaveBeenCalledTimes(1);
    });

    it('returns null when the request never receives a deposit within the budget', async () => {
        const getStatus = vi.fn().mockResolvedValue(withStatus('waiting', { inTxHashes: [] }));

        await expect(
            waitForRelayBridgeSubmission(createEndpoint(getStatus), REQUEST_ID, { interval: 0, times: 3 }),
        ).resolves.toBeNull();
        expect(getStatus).toHaveBeenCalledTimes(3);
    });
});
