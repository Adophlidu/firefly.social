import { delay } from '@dimensiondev/utils/delay';

import { logger } from '#/lib/Logger.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { RelayBridgeStatus } from '#/providers/swap/types.js';

const POLL_INTERVAL_MS = 1000;
const POLL_MAX_ATTEMPTS = 180;
const SUBMISSION_POLL_INTERVAL_MS = 1500;
const SUBMISSION_POLL_MAX_ATTEMPTS = 20;

type RelayBridgeOutcome = 'pending' | 'success' | 'failed';

export interface RecoveredRelayBridgeSubmission {
    hash?: string;
    status: RelayBridgeStatus;
}

/** Terminal bridge failure reported by Relay (`refund`, or `failure` with a refund error). */
export class RelayBridgeFailedError extends Error {
    constructor(public readonly status: RelayBridgeStatus) {
        super(`Relay bridge ${status.status}${status.refundFailReason ? `: ${status.refundFailReason}` : ''}`);
        this.name = 'RelayBridgeFailedError';
    }
}

function isSameHash(a: string, b: string) {
    // EVM hashes are hex and case-insensitive; Solana signatures are base58 and case-sensitive.
    return a.startsWith('0x') ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/**
 * Maps a Relay request status to what the poller does next. The status only counts once Relay has
 * linked the request to the transaction we sent (`inTxHashes`). `refund` is terminal; `failure`
 * is terminal only with a refund error, otherwise Relay is still refunding and a `refund` follows.
 * Every other value (`waiting`, `pending`, `delayed`, unknown ones) keeps polling.
 */
export function resolveRelayBridgeOutcome(status: RelayBridgeStatus, hash: string): RelayBridgeOutcome {
    if (!status.inTxHashes?.some((inTxHash) => isSameHash(hash, inTxHash))) return 'pending';

    switch (status.status) {
        case 'success':
            return 'success';
        case 'refund':
        case 'refunded':
            return 'failed';
        case 'failure':
            return status.refundFailReason && status.refundFailReason !== 'N/A' ? 'failed' : 'pending';
        default:
            return 'pending';
    }
}

interface Options {
    interval?: number;
    times?: number;
}

/**
 * Polls `GET /v1/swap/status` until the Relay bridge request settles on the destination chain.
 * Resolves `true` on success and throws `RelayBridgeFailedError` on a terminal failure. Request
 * errors (rate limit, an unregistered id, network) count as pending. Resolves `false` when the
 * status is still unknown after the budget: the origin transaction is confirmed by then, so the
 * caller carries on as it did before request ids existed.
 */
export async function waitForRelayBridgeStatus(
    endpoint: SwapEndpoint,
    requestId: string,
    hash: string,
    { interval = POLL_INTERVAL_MS, times = POLL_MAX_ATTEMPTS }: Options = {},
): Promise<boolean> {
    for (let attempt = 1; attempt <= times; attempt += 1) {
        const status = await endpoint.getRelayBridgeStatus(requestId).catch(() => null);
        const outcome = status ? resolveRelayBridgeOutcome(status, hash) : 'pending';
        if (outcome === 'success') return true;
        if (status && outcome === 'failed') throw new RelayBridgeFailedError(status);
        if (attempt < times) await delay(interval);
    }

    logger.error(`Relay bridge status still pending after ${times} polls: ${requestId}`);
    return false;
}

/**
 * Polls `GET /v1/swap/status` after an uncertain submit (e.g. a sponsored relay timeout) to detect
 * whether the origin transaction actually landed on-chain. Returns once Relay links an origin hash
 * or reports a terminal failure; returns `null` when the request stays unseen past the budget.
 */
export async function waitForRelayBridgeSubmission(
    endpoint: SwapEndpoint,
    requestId: string,
    { interval = SUBMISSION_POLL_INTERVAL_MS, times = SUBMISSION_POLL_MAX_ATTEMPTS }: Options = {},
): Promise<RecoveredRelayBridgeSubmission | null> {
    for (let attempt = 1; attempt <= times; attempt += 1) {
        const status = await endpoint.getRelayBridgeStatus(requestId).catch(() => null);
        if (status) {
            const hash = status.inTxHashes?.[0];
            if (hash) return { hash, status };
            if (
                status.status === 'refund' ||
                status.status === 'refunded' ||
                (status.status === 'failure' && status.refundFailReason && status.refundFailReason !== 'N/A')
            ) {
                return { status };
            }
        }
        if (attempt < times) await delay(interval);
    }

    return null;
}
