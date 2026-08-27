import { NotImplementedError } from '@dimensiondev/utils/error';

import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import type { Provider } from '#/providers/types/Auth.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import type { ResponseJson } from '#/types/utility.js';

class TwitterAuth implements Provider<SessionPayload> {
    async login(noSession = false, signal?: AbortSignal): Promise<SessionPayload | null> {
        const response = noSession
            ? await twitterSessionHolder.fetchWithoutSession<ResponseJson<SessionPayload>>('/api/twitter/login', {
                  method: 'POST',
                  signal,
              })
            : await twitterSessionHolder.fetch<ResponseJson<SessionPayload>>('/api/twitter/login', {
                  method: 'POST',
                  signal,
              });
        if (!response.success) return null;
        return response.data;
    }

    async logout(signal?: AbortSignal): Promise<void> {
        await twitterSessionHolder.fetchWithoutSession<ResponseJson<SessionPayload>>('/api/twitter/logout', {
            method: 'POST',
            signal,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }

    me(): Promise<Profile> {
        throw new NotImplementedError();
    }
}

export const TwitterAuthProvider = new TwitterAuth();
