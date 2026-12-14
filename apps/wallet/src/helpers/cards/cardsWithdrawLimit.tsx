import type { RenaissWithdrawGasSponsorship } from '@dimensiondev/renaiss/types';
import { i18n } from '@lingui/core';
import { Trans } from '@lingui/react/macro';

import { FIREFLY_API_ERROR_CODES } from '#/constants/error.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';

/** Firefly Support on Telegram (MX-19255): the Chinese group for zh locales, the English one otherwise. */
const SUPPORT_TELEGRAM_EN = 'https://t.me/fireflyapp';
const SUPPORT_TELEGRAM_ZH = 'https://t.me/+OFx_HKqkeB01OGE1';

export function getFireflySupportTelegramUrl(locale: string) {
    return locale.toLowerCase().startsWith('zh') ? SUPPORT_TELEGRAM_ZH : SUPPORT_TELEGRAM_EN;
}

export function openFireflySupportTelegram(locale = i18n.locale) {
    window.open(getFireflySupportTelegramUrl(locale), '_blank', 'noopener,noreferrer');
}

/** 2720: the Cards account used up today's withdrawals; nothing was prepared or sent. */
export function isCardsWithdrawLimitError(error: unknown) {
    return error instanceof RenaissApiError && error.code === FIREFLY_API_ERROR_CODES.RenaissWithdrawQuotaExceeded;
}

/** What the withdraw page knows about today's withdrawals: from the prepare preview, or used up when it answered 2720. */
export interface CardsWithdrawQuota {
    remaining: number;
    /** Unknown when the backend refused with 2720 (its body carries the limit, the error does not). */
    limit: number | null;
}

export function toCardsWithdrawQuota(sponsorship: RenaissWithdrawGasSponsorship | null | undefined) {
    if (!sponsorship || !Number.isFinite(sponsorship.remaining)) return null;
    return {
        remaining: Math.max(0, Math.floor(sponsorship.remaining)),
        limit: Number.isFinite(sponsorship.limit) ? sponsorship.limit : null,
    } satisfies CardsWithdrawQuota;
}

/** The app's toast for the daily limit (MX-19255), with a link to Firefly Support on Telegram. */
export function enqueueCardsWithdrawLimitMessage(options?: { toastId?: string }) {
    enqueueErrorMessage(<Trans>Withdrawal limit reached</Trans>, {
        toastId: options?.toastId,
        description: <Trans>Daily withdrawal limit reached. Contact Firefly Support for help.</Trans>,
        action: { label: <Trans>Open Telegram</Trans>, onClick: () => openFireflySupportTelegram() },
    });
}
