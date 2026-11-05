import type { SocialSource } from '@dimensiondev/enums';

const PENDING_FOLLOW_KEY = 'firefly:pending-follow';
/** A sign-in that takes longer than this no longer completes the follow. */
const PENDING_FOLLOW_TTL = 10 * 60 * 1000;

interface PendingFollow {
    source: SocialSource;
    profileId: string;
    createdAt: number;
}

function getStorage() {
    try {
        return typeof window === 'undefined' ? null : window.sessionStorage;
    } catch {
        return null;
    }
}

/**
 * Remembers a Follow clicked while signed out. Kept in sessionStorage because signing in
 * may leave the page (the signup flow returns through `?next=`).
 */
export function savePendingFollow(source: SocialSource, profileId: string, now = Date.now()) {
    const pending: PendingFollow = { source, profileId, createdAt: now };
    try {
        getStorage()?.setItem(PENDING_FOLLOW_KEY, JSON.stringify(pending));
    } catch {
        // Storage full or blocked: the visitor just clicks Follow again after signing in.
    }
}

/** Returns true, and clears it, when a fresh pending follow matches this profile. */
export function consumePendingFollow(source: SocialSource, profileId: string, now = Date.now()) {
    const storage = getStorage();
    if (!storage) return false;
    try {
        const raw = storage.getItem(PENDING_FOLLOW_KEY);
        if (!raw) return false;
        const pending = JSON.parse(raw) as Partial<PendingFollow>;
        const expired = typeof pending.createdAt !== 'number' || now - pending.createdAt > PENDING_FOLLOW_TTL;
        if (expired) {
            storage.removeItem(PENDING_FOLLOW_KEY);
            return false;
        }
        if (pending.source !== source || pending.profileId !== profileId) return false;
        storage.removeItem(PENDING_FOLLOW_KEY);
        return true;
    } catch {
        return false;
    }
}
