'use client';

import { AsyncStatus, SessionType } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import dayjs from 'dayjs';
import { signOut } from 'next-auth/react';

import { createSelectors } from '#/helpers/createSelector.js';
import { getBootSession } from '#/helpers/getBootSession.js';
import { isSameSession } from '#/helpers/isSameSession.js';
import { logger } from '#/libs/Logger.js';
import { ThirdPartySession } from '#/providers/third-party/Session.js';
import { thirdPartySessionHolder } from '#/providers/third-party/SessionHolder.js';
import { runTwitterAuthCleanup } from '#/providers/twitter/AuthTransition.js';
import type { ThirdPartySessionType } from '#/providers/types/ThirdParty.js';
import { connectThirdPartySession, reportThirdPartySessionError } from '#/services/connectThirdPartySession.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';

const state = createProfileState(
    {},
    {
        name: 'third-party-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state || bom.location?.pathname.includes('/telegram/login')) return;

            state.upgrade();

            let session: ThirdPartySessionType | null = null;
            try {
                session = (await getBootSession()) as unknown as ThirdPartySessionType;
                if (
                    !session?.user ||
                    !session.token ||
                    (session.type !== SessionType.Google && session.type !== SessionType.Apple)
                ) {
                    return;
                }

                const thirdPartySession = session.user?.id
                    ? new ThirdPartySession(
                          session.type,
                          session.user.id,
                          session.token.id_token,
                          session.token.createdAt,
                          session.token.expiresAt,
                          {
                              nonce: session.token.nonce,
                          },
                      )
                    : null;
                if (!thirdPartySession) return;

                const createdAt = dayjs((session.token.createdAt || 0) * 1000);
                const isRecentLogin = dayjs().diff(createdAt, 'minute') < 5;

                const isNewSession = !state.accounts.some((x) =>
                    isSameSession(thirdPartySession, x.session as ThirdPartySession),
                );

                const foundNewSessionFromServer = isNewSession && isRecentLogin;
                if (!foundNewSessionFromServer) return;

                state.__setStatus__(AsyncStatus.Pending);

                logger.info('[useThirdPartyProfileStore] state.accounts:', state.accounts.length);
                logger.info('[useThirdPartyProfileStore] getSession result:', session?.type, session?.user?.id);
                await connectThirdPartySession(thirdPartySession, {
                    email: session.user?.email,
                    image: session.user?.image,
                });
            } catch (error) {
                if (reportThirdPartySessionError(error, session)) return;

                await runTwitterAuthCleanup(() => signOut({ redirect: false }));
                state.clear();
                thirdPartySessionHolder.removeSession();
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useThirdPartyProfileStore = createSelectors(state, customSelectors);
