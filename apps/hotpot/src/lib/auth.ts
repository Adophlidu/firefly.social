import { FireflyAuthClient } from '@dimensiondev/auth';
import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

/**
 * Reads the shared `firefly-state` localStorage session used across every
 * firefly.social/* sub-site on the same origin. No config needed: defaults
 * to production Firefly and web-mode token maintenance.
 */
export const fireflyAuthClient = new FireflyAuthClient({ mode: 'web' });

/**
 * Resolves the current bearer header, or `{}` when signed out. Never gates
 * the caller — an unauthenticated request is the backend's call to make.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Best-effort Firefly profile id from the shared `firefly-state` store. */
export function getFireflyProfileId(): string | null {
    try {
        const raw = localStorage.getItem('firefly-state');
        if (!raw) return null;
        const store = JSON.parse(raw) as {
            state?: { currentProfileSession?: unknown };
        };
        const session = store.state?.currentProfileSession;
        if (typeof session !== 'string') return null;
        const bodySegment = session.split(':')[1];
        if (!bodySegment) return null;
        const body = JSON.parse(atob(bodySegment)) as { profileId?: string };
        return typeof body.profileId === 'string' ? body.profileId : null;
    } catch {
        return null;
    }
}

export function getFireflyProfileUrl(): string {
    const profileId = getFireflyProfileId();
    return profileId ? `${SITE_URL_OFFICIAL}/profile/${profileId}` : `${SITE_URL_OFFICIAL}/profile`;
}
