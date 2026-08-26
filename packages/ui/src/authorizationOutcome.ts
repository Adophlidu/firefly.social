import { t } from '@lingui/core/macro';

import type { ChatAuthorizationOutcome } from '#/chatToolTypes.js';

/** User-facing copy for a completed authorization part, matching eve's frontend guide. */
export function authorizationOutcomeCopy(
    displayName: string,
    outcome: ChatAuthorizationOutcome | undefined,
): string {
    switch (outcome) {
        case 'authorized':
            return t`${displayName} connected.`;
        case 'declined':
            return t`${displayName} authorization declined.`;
        case 'failed':
            return t`${displayName} authorization failed.`;
        case 'timed-out':
            return t`${displayName} authorization timed out.`;
        default:
            return t`${displayName} authorization completed.`;
    }
}
