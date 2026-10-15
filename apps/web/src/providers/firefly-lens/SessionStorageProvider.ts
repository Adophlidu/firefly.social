import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { SessionType, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { EnvironmentConfig, IStorageProvider } from '@lens-protocol/client';
import z from 'zod';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { resolveFireflyLensSessionKey } from '#/providers/firefly-lens/resolveFireflyLensSessionKey.js';
import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { resolveLensSessionKey } from '#/providers/lens/resolveLensSessionKey.js';

const FireflyLensSessionScheme = z.object({
    data: z.object({
        accessToken: z.string(),
        idToken: z.string(),
        refreshToken: z.string(),
    }),
    metadata: z.object({
        createdAt: z.number(),
        updatedAt: z.number(),
        version: z.number(),
    }),
});

export class FireflyLensSessionStorageProvider implements IStorageProvider {
    constructor(
        private environment: EnvironmentConfig,
        private session?: FireflyLensSession,
    ) {}

    get sessionKey() {
        return resolveFireflyLensSessionKey(this.environment);
    }

    getItem(key: string) {
        key = key === resolveLensSessionKey(this.environment) ? this.sessionKey : key;
        if (key !== this.sessionKey) return bom.localStorage?.getItem(key) ?? null;

        const session = this.session ?? getSessionFromStorage(SessionType.FireflyLens);
        if (!session) return null;

        return JSON.stringify({
            data: {
                accessToken: session.token,
                idToken: session.identityToken || '',
                refreshToken: session.refreshToken,
            },
            metadata: {
                createdAt: session.createdAt || Date.now(),
                updatedAt: Date.now(),
                version: 3,
            },
        });
    }

    setItem(key: string, value: string) {
        key = key === resolveLensSessionKey(this.environment) ? this.sessionKey : key;
        if (key !== this.sessionKey) {
            bom.localStorage?.setItem(key, value);
            return;
        }

        const parsed = FireflyLensSessionScheme.safeParse(parseJson(value));
        if (!parsed.success) {
            bom.localStorage?.setItem(key, value);
            return;
        }

        const oldSession = this.session ?? getSessionFromStorage(SessionType.FireflyLens);
        if (!oldSession) return;

        const now = Date.now();
        this.session = new FireflyLensSession(
            oldSession.profileId,
            parsed.data.data.accessToken,
            now,
            now + SEVEN_DAYS,
            parsed.data.data.refreshToken,
            oldSession.address,
            parsed.data.data.idToken,
        );
        updateCurrentSessionToStorage(Source.FireflyLens, this.session);
    }

    removeItem(key: string) {
        key = key === resolveLensSessionKey(this.environment) ? this.sessionKey : key;
        if (key !== this.sessionKey) {
            bom.localStorage?.removeItem(key);
            return;
        }

        return;
    }
}
