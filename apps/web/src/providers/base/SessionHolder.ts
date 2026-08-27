import { NotImplementedError } from '@dimensiondev/utils/error';

import { queryClient } from '#/configs/queryClient.js';
import type { NextFetchersOptions } from '#/helpers/fetch.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { resolveSourceFromSessionType } from '#/helpers/resolveSource.js';
import type { Session } from '#/providers/types/Session.js';

export class SessionHolder<T extends Session> {
    protected internalSession: T | null = null;
    private sessionTransition = 0;

    private resetQueries() {
        if (!this.session) return;
        const source = resolveSourceFromSessionType(this.session.type);
        queryClient.removeQueries({ queryKey: ['profile', source] });
        queryClient.removeQueries({ queryKey: ['profile-is-muted', source] });
        queryClient.invalidateQueries({ queryKey: ['@internal', 'suggested-follows', source] });
        queryClient.invalidateQueries({ queryKey: ['suggested-follows', source] });
    }

    get session() {
        return this.internalSession;
    }

    get sessionRequired() {
        if (!this.internalSession) throw new Error('No session found.');
        return this.internalSession;
    }

    assertSession(message?: string) {
        try {
            return this.sessionRequired;
        } catch (error: unknown) {
            if (typeof message === 'string') throw new Error(message);
            throw error;
        }
    }

    refreshSession(): Promise<T> {
        throw new NotImplementedError();
    }

    async resumeSession(session: T): Promise<void> {
        this.sessionTransition += 1;
        const transition = this.sessionTransition;
        const isSwitchingAccount =
            this.internalSession &&
            (this.internalSession.type !== session.type || this.internalSession.profileId !== session.profileId);
        if (isSwitchingAccount) {
            this.resetQueries();
            this.internalSession = null;
            await cancelAndRemoveFollowingQueries(queryClient);
        } else {
            this.resetQueries();
        }
        if (transition !== this.sessionTransition) throw new SessionTransitionSupersededError();
        this.internalSession = session;
    }

    removeSession() {
        this.sessionTransition += 1;
        if (this.internalSession) void cancelAndRemoveFollowingQueries(queryClient);
        this.resetQueries();
        this.internalSession = null;
    }

    withSession<K extends (session: T | null) => unknown>(callback: K, required = false) {
        return callback(required ? this.sessionRequired : this.session) as ReturnType<K>;
    }

    fetchWithSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions): Promise<T> {
        throw new NotImplementedError();
    }

    fetchWithoutSession<T>(url: string, init?: RequestInit, options?: NextFetchersOptions): Promise<T> {
        throw new NotImplementedError();
    }

    /**
     * Fetch w/ or w/o session.
     *
     * withSession = true: fetch with session
     * withSession = false: fetch without session
     * withSession = undefined: fetch with session if session exists
     * @param url
     * @param init
     * @param withSession
     */
    fetch<T>(url: string, init?: RequestInit, options?: NextFetchersOptions & { withSession?: boolean }): Promise<T> {
        if (options?.withSession === true) return this.fetchWithSession<T>(url, init, options);
        if (options?.withSession === false) return this.fetchWithoutSession<T>(url, init, options);
        if (this.session) return this.fetchWithSession<T>(url, init, options);
        return this.fetchWithoutSession<T>(url, init, options);
    }
}

export class SessionTransitionSupersededError extends Error {
    constructor() {
        super('Session transition was superseded by a newer account change.');
        this.name = 'SessionTransitionSupersededError';
    }
}
