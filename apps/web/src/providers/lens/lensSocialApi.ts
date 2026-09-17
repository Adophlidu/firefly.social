import { Source } from '@dimensiondev/enums';

import { SOCIAL_API_URL } from '#/constants/socialApi.js';
import { fetch } from '#/helpers/fetch.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { ensureLensSessionIsValid } from '#/providers/lens/ensureLensSessionIsValid.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { ProfileEditable } from '#/providers/types/SocialMedia.js';

interface LensSocialApiResponse {
    success: boolean;
    data?: {
        blocked?: boolean;
        unblocked?: boolean;
        updated?: boolean;
    };
    error?: { message?: string };
}

function encodePlatformToken(accessToken: string): string {
    return btoa(JSON.stringify({ accessToken }));
}

async function getValidLensSession(): Promise<LensSession> {
    const session = lensSessionHolder.sessionRequired;
    const validSession = await ensureLensSessionIsValid(session);
    if (validSession !== session) {
        updateCurrentSessionToStorage(Source.Lens, validSession);
        await lensSessionHolder.resumeSession(validSession);
    }
    return validSession;
}

async function requestLensBlockAction(
    profileId: string,
    method: 'DELETE' | 'POST',
): Promise<LensSocialApiResponse['data']> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/profiles/lens/${encodeURIComponent(profileId)}/block`,
        {
            method,
            headers: {
                'X-Platform-Token': encodePlatformToken(session.token),
            },
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data;
}

export async function blockLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensBlockAction(profileId, 'POST');
    return data?.blocked ?? true;
}

export async function unblockLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensBlockAction(profileId, 'DELETE');
    return data?.unblocked ?? true;
}

export async function updateLensProfileViaSocialApi(profile: ProfileEditable): Promise<boolean> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/profiles/lens/me`,
        {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Platform-Token': encodePlatformToken(session.token),
            },
            body: JSON.stringify(profile),
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data?.updated ?? true;
}
