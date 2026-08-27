import { PageRoute } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { delay } from '@dimensiondev/utils/delay';
import { t } from '@lingui/core/macro';
import { useEffect, useState } from 'react';

import {
    EVENT_FIREFLY_SESSION_EXPIRED,
    EVENT_FIREFLY_SESSION_FORBIDDEN,
    EVENT_FIREFLY_SESSION_REFRESHED,
    EVENT_FIREFLY_SESSION_SWITCHED,
    EVENT_FIREFLY_SESSION_UNAUTHORIZED,
} from '#/constants/event.js';
import { listenCustomEvent } from '#/helpers/dispatchCustomEvents.js';
import { enqueueForbiddenMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { writeHomeSessionHint } from '#/helpers/homeSessionHint.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { SessionFactory } from '#/providers/base/SessionFactory.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { removeAccountByProfileId, removeAllAccounts, removeCurrentAccount } from '#/services/account.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useWatchAccountChange() {
    const [isForbiddenError, setIsForbiddenError] = useState(false);

    useEffect(() => {
        const abortController = new AbortController();

        listenCustomEvent(
            EVENT_FIREFLY_SESSION_FORBIDDEN,
            async () => {
                if (!bom.location) return;
                if (!fireflySessionHolder.session) return;

                setIsForbiddenError(true);
                abortController.abort();
                enqueueForbiddenMessage();
                // The server-side hint must fail closed as soon as the session is
                // known to be invalid. Local account cleanup can involve multiple
                // persisted stores and must not delay or prevent this write.
                writeHomeSessionHint('0');
                await removeAllAccounts();

                await delay(5000);

                bom.location.href = PageRoute.Signup;
            },
            { signal: abortController.signal },
        );

        let handledUnauthorized = false;
        listenCustomEvent(
            EVENT_FIREFLY_SESSION_UNAUTHORIZED,
            async () => {
                // SessionHolder already dedupes the dispatch, but guard here too in
                // case the listener is re-registered before navigation completes.
                if (handledUnauthorized) return;
                handledUnauthorized = true;

                enqueueWarningMessage(t`Your session has expired. Please sign in again.`);
                // Clear every local session so the next visit starts clean. This runs
                // in-app (signOut + stores live inside the providers); the global-error
                // signed-out screen only handles the "Go to login" navigation.
                writeHomeSessionHint('0');
                await removeAllAccounts();
            },
            { signal: abortController.signal },
        );

        listenCustomEvent(
            EVENT_FIREFLY_SESSION_SWITCHED,
            () => {
                // `firefly-state` is shared across tabs. The other tab already
                // committed the new account, so reload this tab's in-memory
                // stores without running global logout cleanup against B.
                bom.location?.reload();
            },
            { signal: abortController.signal },
        );

        listenCustomEvent(
            EVENT_FIREFLY_SESSION_EXPIRED,
            async (e) => {
                const { account, source } = e.detail;
                if (account) {
                    await removeAccountByProfileId(account.profile.profileSource, account.profile.profileId);
                } else if (source) {
                    await removeCurrentAccount(source);
                }

                const message = account
                    ? t`This account has expired, please log in again.`
                    : source
                      ? t`Your ${resolveSourceName(source)} login token has expired. Please sign in again.`
                      : undefined;
                if (message) {
                    enqueueWarningMessage(message);
                }
            },
            { signal: abortController.signal },
        );

        listenCustomEvent(
            EVENT_FIREFLY_SESSION_REFRESHED,
            (e) => {
                const session = SessionFactory.createSession<FireflySession>(e.detail);
                const state = useFireflyProfileStore.getState();
                const account = state.accounts.find((a) => a.session.profileId === session.profileId);
                if (account) state.updateCurrentAccount({ ...account, session });
            },
            { signal: abortController.signal },
        );

        return () => abortController.abort();
    }, []);

    return { isForbiddenError };
}
