import type { SignupStep, ThirdPartySource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { signIn } from 'next-auth/react';

import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseLoginModal } from '#/controllers/openLoginModal.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { rememberTelegramAuthIntent } from '#/helpers/telegramAuthIntent.js';
import { getTelegramLoginUrl } from '#/providers/firefly/auth/getTelegramLoginUrl.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { rememberAuthReturnPath, rememberSignupReturnStep } from '#/services/resolveSignupReturnPath.js';

interface StartThirdPartyAuthOptions {
    /**
     * The /signup step to come back to after a login that leaves the page
     * (Telegram). Google and Apple return to the current URL on their own.
     */
    returnStep?: SignupStep;
    /** Any other page to come back to after a Telegram login; wins over `returnStep`. */
    returnPath?: string;
    /** hide the back button of the email login modal */
    noBackButton?: boolean;
}

/**
 * Starts a Google, Apple, Telegram or Email login. When a Firefly session
 * already exists the account is bound to it instead (bindOrRestoreFireflySession).
 */
export async function startThirdPartyAuth(source: ThirdPartySource, options?: StartThirdPartyAuthOptions) {
    switch (source) {
        case Source.Telegram: {
            const url = await getTelegramLoginUrl();
            if (!url) return;
            if (options?.returnPath) rememberAuthReturnPath(options.returnPath);
            else rememberSignupReturnStep(options?.returnStep);
            // The callback carries nothing that ties it to this browser; leave a mark it can check.
            rememberTelegramAuthIntent(fireflySessionHolder.session?.profileId ?? null);
            location.href = url;
            return;
        }
        case Source.Apple:
        case Source.Google:
            await signIn(resolveSourceInUrl(source));
            return;
        case Source.Email:
            await openAndWaitForCloseLoginModal({
                source: Source.Email,
                options: options?.noBackButton ? { noBackButton: true } : undefined,
            });
            // the email login does not refresh the connections itself
            await queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
            return;
        default:
            safeUnreachable(source);
    }
}
