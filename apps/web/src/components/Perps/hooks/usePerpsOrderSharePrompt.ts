'use client';

import { FileMimeType } from '@dimensiondev/enums';
import { decodePerpsMutationSettled, decodePerpsMutationStarted } from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import { useEffect } from 'react';

import { promptPerpsWeeklyRecap } from '#/components/Perps/hooks/usePerpsWeeklyRecapNudge.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import {
    type PerpsOrderShare,
    rememberPerpsPromptKey,
    resetPerpsClosePrompt,
    resolvePerpsCloseShare,
    resolvePerpsOrderShare,
    shouldPromptPerpsClose,
} from '#/components/Perps/perpsOrderShare.js';
import { notePerpsSharePrompt } from '#/components/Perps/perpsRecapNudge.js';
import {
    fetchPerpsCloseResult,
    fetchPerpsShareIdentity,
    openPerpsTradeCompose,
    type PerpsCloseResult,
} from '#/components/Perps/perpsTradeShare.js';
import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { enqueueLinkInfoMessage, enqueueLinkSuccessMessage } from '#/helpers/enqueueLinkMessage.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { PerpsWeeklyRecap } from '#/helpers/perps/buildPerpsWeeklyRecap.js';
import {
    formatPerpsShareRoe,
    PERPS_CLOSED_SHARE_IMAGE_FILE_NAME,
    PERPS_SHARE_IMAGE_ASPECT_RATIO,
    toPerpsShareLink,
} from '#/helpers/perpsShareImage.js';
import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { logger } from '#/libs/Logger.js';
import { fetchPerpsShareImage } from '#/services/fetchPerpsShareImage.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/** What the development console hook's `recap()` shows when given nothing. */
const SAMPLE_WEEKLY_RECAP: PerpsWeeklyRecap = {
    closedTrades: 12,
    winRate: 67,
    longShare: 75,
    mostTradedCoin: 'BTC',
    bestTrade: { coin: 'ETH', percent: 12.35 },
    weekReturn: 8.5,
    startTime: Date.UTC(2026, 11, 3),
    endTime: Date.UTC(2026, 11, 10),
};

/** Settled order ids already looked at, so a re-delivered event never prompts twice. */
const handledCloses = new Set<string>();
/** Positions (`address:coin:side`) whose partial cut already prompted once. */
const promptedPartials = new Set<string>();
/** A started operation whose result never arrives (the wallet was closed) stops blocking after this. */
const SUBMITTING_TIMEOUT_MS = 60_000;

function promptOpenShare(share: PerpsOrderShare, address: string) {
    const coinName = toPerpsCoinDisplayName(share.coin);
    const link = toPerpsShareLink(share.coin, share.side);
    notePerpsSharePrompt();
    enqueueLinkSuccessMessage(
        share.side === 'long'
            ? t`You are long ${coinName}. Share this trade?`
            : t`You are short ${coinName}. Share this trade?`,
        {
            href: link,
            actionLabel: t`Share`,
            onOpen: () =>
                void openPerpsTradeCompose({
                    coin: share.coin,
                    user: address,
                    text:
                        share.side === 'long'
                            ? t`Just went long $${coinName} on Firefly.`
                            : t`Just went short $${coinName} on Firefly.`,
                    link,
                }),
        },
    );
}

// The preview shows a blob: object URL; revoke the previous one when a new card is generated.
let lastObjectUrl: string | null = null;

/** Renders the closed-trade card and opens its preview, whose Post opens the composer. */
async function openCloseShareCard(result: PerpsCloseResult, address: string) {
    const coinName = toPerpsCoinDisplayName(result.coin);
    const roe = formatPerpsShareRoe(result.roe);
    try {
        const identity = await fetchPerpsShareIdentity(address);
        const blob = await fetchPerpsShareImage({
            coin: result.coin,
            side: result.side,
            leverage: result.leverage,
            roe: result.roe,
            entryPrice: result.entryPrice,
            markPrice: result.exitPrice,
            closed: true,
            identity,
        });
        if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
        lastObjectUrl = URL.createObjectURL(blob);
        openShareImageModal({
            imageUrl: lastObjectUrl,
            aspectRatio: PERPS_SHARE_IMAGE_ASPECT_RATIO,
            fileName: PERPS_CLOSED_SHARE_IMAGE_FILE_NAME,
            enableCopy: true,
            onPost: () => {
                const file = new File([blob], PERPS_CLOSED_SHARE_IMAGE_FILE_NAME, {
                    type: blob.type || FileMimeType.PNG,
                });
                void openPerpsTradeCompose({
                    coin: result.coin,
                    // What is left of a cut position goes on the Take as its position snapshot.
                    user: result.fullyClosed ? undefined : address,
                    text:
                        result.side === 'long'
                            ? t`Closed my $${coinName} long on Firefly at ${roe} ROE.`
                            : t`Closed my $${coinName} short on Firefly at ${roe} ROE.`,
                    link: toPerpsShareLink(result.coin, result.side),
                    images: [createLocalMediaObject(file)],
                });
            },
        });
    } catch {
        enqueueErrorMessage(t`Failed to generate the share image. Please try again.`);
    }
}

/** Percent only: the dollar result would give away the size of the account. Losses prompt too. */
function promptCloseShare(result: PerpsCloseResult, address: string) {
    const coinName = toPerpsCoinDisplayName(result.coin);
    const roe = formatPerpsShareRoe(result.roe);
    const message = result.fullyClosed
        ? result.side === 'long'
            ? t`You closed your ${coinName} long at ${roe} ROE. Share the result?`
            : t`You closed your ${coinName} short at ${roe} ROE. Share the result?`
        : result.side === 'long'
          ? t`You cut your ${coinName} long at ${roe} ROE. Share the result?`
          : t`You cut your ${coinName} short at ${roe} ROE. Share the result?`;
    notePerpsSharePrompt();
    enqueueLinkInfoMessage(message, {
        href: toPerpsShareLink(result.coin, result.side),
        actionLabel: t`Share`,
        onOpen: () => void openCloseShareCard(result, address),
    });
}

/**
 * After a filled order, offers to post about it with one dismissible toast, never a modal:
 * - an order that opened a position offers a Take on the market (the plain composer when the user
 *   cannot publish a Take), with a link that opens the same order form for readers;
 * - an order that closed or cut a position offers the closed-trade card: direction, leverage,
 *   entry and exit price and the ROE, read from the order's fills once they land.
 * No prompt while another perps operation of the user is still being submitted.
 */
export function usePerpsOrderSharePrompt(address?: string) {
    const subscribeToWalletEvents = useGlobalState.use.subscribeToWalletEvents();

    useEffect(() => {
        if (!address) return;
        const abort = new AbortController();
        // Operations started and not yet settled, by request id, with their start time.
        const submitting = new Map<string, number>();
        const isSubmitting = () => {
            const now = Date.now();
            for (const [requestId, startedAt] of submitting) {
                if (now - startedAt > SUBMITTING_TIMEOUT_MS) submitting.delete(requestId);
            }

            return submitting.size > 0;
        };
        const isOwn = (eventAddress?: string) => !eventAddress || eventAddress.toLowerCase() === address.toLowerCase();

        const handleSettled = (data: unknown) => {
            const decoded = decodePerpsMutationSettled(data);
            if (!decoded.ok || !isOwn(decoded.value.address)) return;
            if (decoded.value.requestId) submitting.delete(decoded.value.requestId);

            const open = resolvePerpsOrderShare(decoded.value);
            if (open) {
                resetPerpsClosePrompt(promptedPartials, address, open);
                if (!isSubmitting()) promptOpenShare(open, address);
                return;
            }

            const close = resolvePerpsCloseShare(decoded.value);
            if (!close) return;
            const closeKey = `${close.coin}:${close.orderIds.toSorted((a, b) => a - b).join(',')}`;
            if (handledCloses.has(closeKey)) return;
            rememberPerpsPromptKey(handledCloses, closeKey);

            fetchPerpsCloseResult(address, close, abort.signal)
                .then((result) => {
                    if (!result || abort.signal.aborted || isSubmitting()) return;
                    if (shouldPromptPerpsClose(promptedPartials, address, result)) promptCloseShare(result, address);
                })
                .catch((error) => {
                    if (!abort.signal.aborted) logger.warn('Failed to read the perps close result.', error);
                });
        };

        const unsubscribeStarted = subscribeToWalletEvents('PERPS_MUTATION_STARTED', (data) => {
            const decoded = decodePerpsMutationStarted(data);
            if (decoded.ok && isOwn(decoded.value.address)) submitting.set(decoded.value.requestId, Date.now());
        });
        const unsubscribeSettled = subscribeToWalletEvents('PERPS_MUTATION_SETTLED', handleSettled);

        // Development only: exercise the prompts without placing an order.
        const devHandle =
            process.env.NODE_ENV === 'development' && typeof window !== 'undefined'
                ? {
                      settled: handleSettled,
                      open: (share: PerpsOrderShare) => promptOpenShare(share, address),
                      close: (result: PerpsCloseResult) => promptCloseShare(result, address),
                      // The weekly recap nudge with sample figures, ignoring the once-a-week limit.
                      recap: (recap: PerpsWeeklyRecap = SAMPLE_WEEKLY_RECAP) => promptPerpsWeeklyRecap(address, recap),
                  }
                : null;
        if (devHandle) {
            Object.defineProperty(window, '__FIREFLY_PERPS_SHARE_PROMPT__', { value: devHandle, configurable: true });
        }

        return () => {
            abort.abort();
            unsubscribeStarted();
            unsubscribeSettled();
            if (devHandle) Reflect.deleteProperty(window, '__FIREFLY_PERPS_SHARE_PROMPT__');
        };
    }, [address, subscribeToWalletEvents]);
}
