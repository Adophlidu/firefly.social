import { getSession } from 'next-auth/react';

let bootSession: ReturnType<typeof getSession> | null = null;

/**
 * The NextAuth session as it stood when the page loaded, fetched once and shared by
 * every profile store that restores from it. Not for flows that just signed in:
 * those need a fresh `getSession()`.
 */
export function getBootSession() {
    bootSession ??= getSession().catch((error: unknown) => {
        // Let the next caller retry instead of replaying the failure.
        bootSession = null;
        throw error;
    });
    return bootSession;
}
