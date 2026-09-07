import { Source } from '@dimensiondev/enums';
import { t } from '@lingui/core/macro';

import { TwitterAppCredentialRevokedError } from '#/constants/error.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';

const RE_PROMPT_COOLDOWN = 60_000;
let lastPromptAt = 0;

export function isTwitterAppCredentialRevokedError(error: unknown): error is TwitterAppCredentialRevokedError {
    return (
        error instanceof TwitterAppCredentialRevokedError ||
        (error instanceof Error && error.name === 'TwitterAppCredentialRevokedError')
    );
}

interface CheckTwitterAppCredentialErrorOptions {
    /**
     * Also show a warning toast. Leave false when the caller already surfaces its
     * own error message for this error (e.g. mutation hooks via enqueueMessageFromError,
     * which routes through getErrorMessageFromError) to avoid a double toast.
     */
    showToast?: boolean;
}

/**
 * When an X request fails because the app-level credentials are dead — the message
 * matched `isTwitterAppCredentialError` and was rethrown as
 * `TwitterAppCredentialRevokedError` — nudge the user to sign in to X again instead
 * of leaving the raw "spend cap" vendor error on screen. Guarded so a burst of
 * failing queries only opens one modal (+ optional toast).
 */
export function checkTwitterAppCredentialError(
    error: unknown,
    { showToast = false }: CheckTwitterAppCredentialErrorOptions = {},
): boolean {
    if (typeof window === 'undefined' || !isTwitterAppCredentialRevokedError(error)) return false;

    const now = Date.now();
    if (now - lastPromptAt < RE_PROMPT_COOLDOWN) return true;
    lastPromptAt = now;

    if (showToast) {
        enqueueWarningMessage(t`Your X login has expired. Please sign in to X again.`, {
            key: 'twitter-app-credential-revoked',
        });
    }
    openLoginModalWithGuard({ source: Source.Twitter });
    return true;
}
