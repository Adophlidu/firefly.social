import { AsyncStatus } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { z } from 'zod/v3';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

import { logger } from '#/libs/Logger.js';
import { SessionFactory } from '#/providers/base/SessionFactory.js';
import type { Account } from '#/providers/types/Account.js';
import type { Session } from '#/providers/types/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ProfileStoreSchema } from '#/schemas/ProfileStore.js';

type State = z.infer<typeof ProfileStoreSchema>;

export interface SessionState {
    status: AsyncStatus;
    accounts: Account[];
    currentProfile: Profile | null;
    currentProfileSession: Session | null;
}

export function setSessionStateToStorage(storageKey: string, newValue: StorageValue<SessionState>) {
    const state = newValue.state as SessionState;
    localStorage.setItem(
        storageKey,
        JSON.stringify({
            ...newValue,
            state: {
                ...state,
                accounts: state.accounts.map((account) => ({
                    ...account,
                    session: account.session.serialize(),
                })),
                currentProfileSession: state.currentProfileSession ? state.currentProfileSession?.serialize() : null,
            },
        }),
    );
}

export function createSessionStorage(): PersistStorage<SessionState> {
    return {
        getItem(name) {
            const raw = localStorage.getItem(name);
            if (!raw) return null;

            const parsedState = parseJson<State>(raw);
            if (!parsedState) return null;

            const output = ProfileStoreSchema.safeParse({
                ...parsedState,
                state: {
                    ...parsedState.state,
                    // for legacy version don't have status field
                    // so we need to provide a default value to bypass the schema validation
                    status: parsedState.state.status ?? AsyncStatus.Idle,
                    // for legacy version don't have accounts field
                    // so we need to provide a default value to bypass the schema validation
                    accounts: parsedState.state.accounts ?? [],
                },
            });
            if (!output.success) {
                logger.error(`[${name}] zod validation failure:`, output.error);
                return null;
            }

            try {
                return {
                    ...parsedState,
                    state: {
                        ...parsedState.state,
                        status: parsedState.state.status ?? AsyncStatus.Idle,
                        accounts:
                            parsedState.state.accounts?.map((account) => ({
                                ...account,
                                session: SessionFactory.createSession(account.session),
                            })) ?? [],
                        currentProfileSession: parsedState.state.currentProfileSession
                            ? SessionFactory.createSession(parsedState.state.currentProfileSession)
                            : null,
                    },
                };
            } catch (error) {
                // Rehydrate failure silently logs the user out — surface it.
                captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'createSessionStorage' });
                return null;
            }
        },
        setItem(name, newValue) {
            setSessionStateToStorage(name, newValue);
        },
        removeItem(name) {
            localStorage.removeItem(name);
        },
    };
}
